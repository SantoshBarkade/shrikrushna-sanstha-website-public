<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Resource handler: albums_reorder (atomic display_order swap for gallery_albums)
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query): void {
    if ($method !== 'PUT') {
        Response::error("Method {$method} not allowed for albums_reorder resource.", 405);
    }

    if (!$isAdmin) {
        authenticateAdmin($db);
    }

    $albumId = trim((string)($payload['albumId'] ?? ($payload['album_id'] ?? '')));
    $targetAlbumId = trim((string)($payload['targetAlbumId'] ?? ($payload['target_album_id'] ?? '')));

    if (
        $albumId === '' ||
        $targetAlbumId === '' ||
        !preg_match('/^[a-zA-Z0-9_\-]{1,64}$/', $albumId) ||
        !preg_match('/^[a-zA-Z0-9_\-]{1,64}$/', $targetAlbumId)
    ) {
        Response::error('वैध अल्बम आयडी आणि लक्ष्य अल्बम आयडी आवश्यक आहेत. (Valid albumId and targetAlbumId are required.)', 400);
    }

    if ($albumId === $targetAlbumId) {
        Response::error('अल्बम आणि लक्ष्य अल्बम वेगळे असणे आवश्यक आहे. (Album and target album must be different.)', 400);
    }

    try {
        $db->beginTransaction();

        $rows = $db->query("
            SELECT id, display_order
            FROM gallery_albums
            ORDER BY display_order ASC, created_at DESC, id ASC
            FOR UPDATE
        ")->fetchAll(PDO::FETCH_ASSOC);

        $albumIdx = null;
        $targetIdx = null;
        foreach ($rows as $idx => $row) {
            if ($row['id'] === $albumId) {
                $albumIdx = $idx;
            } elseif ($row['id'] === $targetAlbumId) {
                $targetIdx = $idx;
            }
        }

        if ($albumIdx === null || $targetIdx === null) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            Response::error('अल्बम सापडला नाही. (One or both gallery albums were not found.)', 404);
        }

        $currentOrder = (int)$rows[$albumIdx]['display_order'];
        $targetOrder = (int)$rows[$targetIdx]['display_order'];
        $updateStmt = $db->prepare("UPDATE gallery_albums SET display_order = ? WHERE id = ?");

        if ($currentOrder !== $targetOrder) {
            $updateStmt->execute([$targetOrder, $albumId]);
            $updateStmt->execute([$currentOrder, $targetAlbumId]);
            $newAlbumOrder = $targetOrder;
            $newTargetOrder = $currentOrder;
        } else {
            // Equal display_order values (e.g., 0/0 ties) require re-indexing positions so the swap persists cleanly
            $reordered = $rows;
            $temp = $reordered[$albumIdx];
            $reordered[$albumIdx] = $reordered[$targetIdx];
            $reordered[$targetIdx] = $temp;

            $newAlbumOrder = ($targetIdx + 1) * 10;
            $newTargetOrder = ($albumIdx + 1) * 10;

            foreach ($reordered as $position => $row) {
                $expectedOrder = ($position + 1) * 10;
                if ((int)$row['display_order'] !== $expectedOrder) {
                    $updateStmt->execute([$expectedOrder, $row['id']]);
                }
            }
        }

        $db->commit();

        Response::success([
            'albumId' => $albumId,
            'targetAlbumId' => $targetAlbumId,
            'albumDisplayOrder' => $newAlbumOrder,
            'targetDisplayOrder' => $newTargetOrder,
        ], 'अल्बमचा क्रम यशस्वीरित्या अद्ययावत केला. (Album order updated successfully.)', 200);
    } catch (Throwable $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        error_log("Albums reorder error: " . $e->getMessage());
        Response::error('Failed to reorder gallery albums.', 500);
    }
};
