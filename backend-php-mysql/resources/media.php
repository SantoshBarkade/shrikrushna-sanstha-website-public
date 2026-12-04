<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

require_once __DIR__ . '/../src/MediaHelper.php';

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Media Inventory & Dependency Tracking Resource Handler
 */

return function (PDO $db, string $method, bool $isAdmin, array $payload, array $query, ?callable $fileUnlinker = null): void {
    // All media endpoints are protected admin endpoints
    if (!$isAdmin) {
        authenticateAdmin($db);
        $isAdmin = true;
    }

    if ($method === 'GET') {
        try {
            $mRows = $db->query("
                SELECT id, file_name, original_name, file_path, file_type, mime_type,
                       file_size_bytes, alt_text_mr, alt_text_en, uploaded_by, created_at
                FROM media_files
                ORDER BY created_at DESC, id DESC
            ")->fetchAll(PDO::FETCH_ASSOC);

            if (!empty($mRows)) {
                $refsById = MediaHelper::scanBatch($db, $mRows);
                foreach ($mRows as &$m) {
                    $m['id'] = (int)$m['id'];
                    $m['file_size_bytes'] = (int)$m['file_size_bytes'];
                    if ($m['uploaded_by'] !== null) {
                        $m['uploaded_by'] = (int)$m['uploaded_by'];
                    }

                    $refs = $refsById[$m['id']] ?? [];
                    $m['references'] = $refs;
                    $m['reference_count'] = count($refs);
                    $m['is_referenced'] = count($refs) > 0;
                }
                unset($m);
            }

            Response::success($mRows, null, 200);
        } catch (MediaScanException $e) {
            error_log("Media inventory scan exception: [{$e->getFailedSource()}] " . $e->getMessage());
            Response::error('Failed to verify media references.', 503, ['error_code' => 'MEDIA_SCAN_UNAVAILABLE']);
        } catch (PDOException $e) {
            error_log("Media fetch failed: " . $e->getMessage());
            Response::error('Failed to fetch media inventory.', 500);
        }
    }

    if ($method === 'PUT') {
        $id = (int)($query['id'] ?? ($payload['id'] ?? 0));
        if ($id <= 0) {
            Response::error('मीडिया आयडी आवश्यक आहे. (Media ID is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM media_files WHERE id = ?");
            $chkStmt->execute([$id]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                Response::error('मीडिया फाइल सापडली नाही. (Media file not found.)', 404);
            }

            // Verify that reference scan is available before updating metadata to avoid returning corrupt/zero reference metadata
            $scanResult = MediaHelper::scan($db, (string)($existing['file_name'] ?? ''), (string)($existing['file_path'] ?? ''));
            if (!$scanResult->isComplete()) {
                error_log("Media update aborted: reference scan incomplete for media ID {$id} (source: {$scanResult->getFailedSource()})");
                Response::error(
                    'मीडिया संदर्भ तपासणी उपलब्ध नसल्याने तपशील अद्ययावत करता आला नाही. (Media reference check is unavailable.)',
                    503,
                    ['error_code' => 'MEDIA_SCAN_UNAVAILABLE']
                );
            }

            $altMr = array_key_exists('alt_text_mr', $payload) ? trim((string)$payload['alt_text_mr']) : $existing['alt_text_mr'];
            $altEn = array_key_exists('alt_text_en', $payload) ? trim((string)$payload['alt_text_en']) : $existing['alt_text_en'];

            $upStmt = $db->prepare("
                UPDATE media_files 
                SET alt_text_mr = :alt_mr, alt_text_en = :alt_en 
                WHERE id = :id
            ");
            $upStmt->execute([
                ':alt_mr' => $altMr !== '' ? $altMr : null,
                ':alt_en' => $altEn !== '' ? $altEn : null,
                ':id'     => $id
            ]);

            $fetchStmt = $db->prepare("SELECT * FROM media_files WHERE id = ?");
            $fetchStmt->execute([$id]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);
            if ($updated) {
                $updated['id'] = (int)$updated['id'];
                $updated['file_size_bytes'] = (int)$updated['file_size_bytes'];
                if ($updated['uploaded_by'] !== null) {
                    $updated['uploaded_by'] = (int)$updated['uploaded_by'];
                }
                $refs = $scanResult->getReferences();
                $updated['references'] = $refs;
                $updated['reference_count'] = count($refs);
                $updated['is_referenced'] = count($refs) > 0;
            }

            Response::success($updated, 'मीडिया तपशील अद्ययावत केला. (Media details updated successfully.)', 200);
        } catch (MediaScanException $e) {
            error_log("Media update scan exception for ID {$id}: [{$e->getFailedSource()}] " . $e->getMessage());
            Response::error(
                'मीडिया संदर्भ तपासणी उपलब्ध नसल्याने तपशील अद्ययावत करता आला नाही. (Media reference check is unavailable.)',
                503,
                ['error_code' => 'MEDIA_SCAN_UNAVAILABLE']
            );
        } catch (PDOException $e) {
            error_log("Media update error: " . $e->getMessage());
            Response::error('Failed to update media details.', 500);
        }
    }

    if ($method === 'DELETE') {
        $id = (int)($query['id'] ?? ($payload['id'] ?? 0));
        if ($id <= 0) {
            Response::error('मीडिया आयडी आवश्यक आहे. (Media ID is required.)', 400);
        }

        try {
            $chkStmt = $db->prepare("SELECT * FROM media_files WHERE id = ?");
            $chkStmt->execute([$id]);
            $existing = $chkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                Response::error('मीडिया फाइल सापडली नाही. (Media file not found.)', 404);
            }

            // Fail-closed reference scan across all content tables
            $scanResult = MediaHelper::scan($db, (string)($existing['file_name'] ?? ''), (string)($existing['file_path'] ?? ''));
            if (!$scanResult->isComplete()) {
                error_log("Media deletion aborted: reference scan incomplete for media ID {$id} (failed source: {$scanResult->getFailedSource()})");
                Response::error(
                    'मीडिया संदर्भ तपासणी उपलब्ध नसल्याने फाइल हटवता आली नाही. डेटा सुरक्षिततेसाठी ही प्रक्रिया थांबवली आहे. (Media reference check is currently unavailable. Deletion aborted for data safety.)',
                    503,
                    [
                        'error_code' => 'MEDIA_SCAN_UNAVAILABLE'
                    ]
                );
            }

            $refs = $scanResult->getReferences();
            if (!empty($refs)) {
                $refDetails = [];
                foreach ($refs as $r) {
                    $refDetails[] = "{$r['table']} ({$r['title']})";
                }
                $refListStr = implode(', ', array_slice($refDetails, 0, 5));

                Response::error(
                    "ही फाइल सध्या वेबसाइटवरील मजकुरात वापरली जात असल्याने हटवता येत नाही. संदर्भ: {$refListStr}. कृपया आधी संबंधित घटकातून फाइल काढा.",
                    409,
                    [
                        'error_code' => 'MEDIA_IN_USE',
                        'message_en' => "Cannot delete media because it is currently referenced by content: {$refListStr}. Please remove the reference first.",
                        'references' => $refs
                    ]
                );
            }

            // Only reached if scan was complete AND no references exist
            $delStmt = $db->prepare("DELETE FROM media_files WHERE id = ?");
            $delStmt->execute([$id]);

            $fileUnlinked = false;
            $unlinker = $fileUnlinker ?? 'unlink';

            $targetRel = (string)($existing['file_path'] ?? '');
            $uploadsRoot = __DIR__ . '/../uploads';
            $fullPhysical = MediaHelper::resolvePhysicalPath($targetRel, $uploadsRoot);

            if (MediaHelper::isPathWithinUploads($fullPhysical, $uploadsRoot)) {
                $fileUnlinked = (bool)@$unlinker(realpath($fullPhysical));
            }

            Response::success(null, 'मीडिया फाइल यशस्वीरीत्या हटवली. (Media file deleted successfully.)', 200, [
                'deleted_id'    => $id,
                'file_unlinked' => $fileUnlinked
            ]);
        } catch (MediaScanException $e) {
            error_log("Media deletion scan exception for ID {$id}: [{$e->getFailedSource()}] " . $e->getMessage());
            Response::error(
                'मीडिया संदर्भ तपासणी उपलब्ध नसल्याने फाइल हटवता आली नाही. डेटा सुरक्षिततेसाठी ही प्रक्रिया थांबवली आहे. (Media reference check is currently unavailable. Deletion aborted for data safety.)',
                503,
                [
                    'error_code' => 'MEDIA_SCAN_UNAVAILABLE'
                ]
            );
        } catch (PDOException $e) {
            error_log("Media deletion failed: " . $e->getMessage());
            Response::error('Failed to delete media.', 500);
        }
    }

    if ($method === 'POST' && (($query['action'] ?? ($payload['action'] ?? '')) === 'bulk_delete_unused')) {
        $mode = trim((string)($payload['mode'] ?? 'selected'));
        if (!in_array($mode, ['selected', 'all_unused'], true)) {
            Response::error('Invalid bulk delete mode. Expected selected or all_unused.', 400);
        }

        $requestedIds = [];
        if ($mode === 'selected') {
            $rawIds = $payload['ids'] ?? [];
            if (!is_array($rawIds)) {
                Response::error('ids must be an array.', 400);
            }
            foreach ($rawIds as $rawId) {
                $intId = (int)$rawId;
                if ($intId > 0) {
                    $requestedIds[] = $intId;
                }
            }
            $requestedIds = array_values(array_unique($requestedIds));
            if (empty($requestedIds)) {
                Response::error('कृपया हटवण्यासाठी किमान एक अप्रयुक्त फाइल निवडा. (Please select at least one unused file to delete.)', 400);
            }
            if (count($requestedIds) > 500) {
                Response::error('एका वेळी कमाल ५०० फाइल्स हटवता येतील. (Maximum 500 files per bulk delete request.)', 400);
            }
        }

        try {
            if ($mode === 'all_unused') {
                $rows = $db->query("SELECT * FROM media_files ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);
            } else {
                $placeholders = implode(',', array_fill(0, count($requestedIds), '?'));
                $stmt = $db->prepare("SELECT * FROM media_files WHERE id IN ({$placeholders}) ORDER BY id ASC");
                $stmt->execute($requestedIds);
                $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            }

            // Phase 1: Fail-closed batch verification across ALL candidate rows BEFORE touching DB or disk (17 queries total)
            $verifiedUnused = [];
            $skippedInUse = [];
            $failed = [];
            $foundIds = [];
            $scanMap = !empty($rows) ? MediaHelper::scanBatch($db, $rows) : [];

            foreach ($rows as $row) {
                $id = (int)$row['id'];
                $foundIds[$id] = true;
                $fileName = (string)($row['file_name'] ?? '');
                $filePath = (string)($row['file_path'] ?? '');
                $refs = $scanMap[$id] ?? [];

                if (!empty($refs)) {
                    $skippedInUse[] = [
                        'id'         => $id,
                        'file_name'  => $fileName,
                        'file_path'  => $filePath,
                        'references' => $refs,
                    ];
                } else {
                    $verifiedUnused[] = $row;
                }
            }

            if ($mode === 'selected') {
                foreach ($requestedIds as $reqId) {
                    if (!isset($foundIds[$reqId])) {
                        $failed[] = [
                            'id'        => $reqId,
                            'file_name' => '',
                            'error'     => 'Media record not found.',
                        ];
                    }
                }
            }

            // Phase 2: Delete verified unused files from disk (within uploads/) and DB
            $deletedIds = [];
            $filesUnlinked = 0;
            $unlinker = $fileUnlinker ?? 'unlink';
            $uploadsRoot = __DIR__ . '/../uploads';
            $delStmt = $db->prepare("DELETE FROM media_files WHERE id = ?");

            foreach ($verifiedUnused as $row) {
                $id = (int)$row['id'];
                $fileName = (string)($row['file_name'] ?? '');
                $targetRel = (string)($row['file_path'] ?? '');
                $fullPhysical = MediaHelper::resolvePhysicalPath($targetRel, $uploadsRoot);

                $unlinkedThis = false;
                if (file_exists($fullPhysical)) {
                    if (!MediaHelper::isPathWithinUploads($fullPhysical, $uploadsRoot)) {
                        $failed[] = [
                            'id'        => $id,
                            'file_name' => $fileName,
                            'error'     => 'Unsafe file path outside uploads directory.',
                        ];
                        continue;
                    }
                    $resolvedReal = realpath($fullPhysical);
                    $unlinkedThis = $resolvedReal !== false ? (bool)@$unlinker($resolvedReal) : false;
                    if (!$unlinkedThis) {
                        $failed[] = [
                            'id'        => $id,
                            'file_name' => $fileName,
                            'error'     => 'Failed to delete physical file from disk.',
                        ];
                        continue;
                    }
                    $filesUnlinked++;
                }

                $delStmt->execute([$id]);
                $deletedIds[] = $id;
            }

            $deletedCount = count($deletedIds);
            $skippedCount = count($skippedInUse);
            $failedCount = count($failed);

            Response::success(
                [
                    'deleted_count'           => $deletedCount,
                    'deleted_ids'             => $deletedIds,
                    'files_deleted_from_disk' => $filesUnlinked,
                    'skipped_in_use_count'    => $skippedCount,
                    'skipped_in_use'          => $skippedInUse,
                    'failed_count'            => $failedCount,
                    'failed'                  => $failed,
                ],
                "{$deletedCount} अप्रयुक्त फाइल हटवल्या. ({$deletedCount} unused file(s) deleted.)",
                200
            );
        } catch (MediaScanException $e) {
            error_log("Bulk media deletion scan exception: [{$e->getFailedSource()}] " . $e->getMessage());
            Response::error(
                'मीडिया संदर्भ तपासणी उपलब्ध नसल्याने फाइल्स हटवता आल्या नाहीत. (Media reference check is currently unavailable.)',
                503,
                ['error_code' => 'MEDIA_SCAN_UNAVAILABLE']
            );
        } catch (PDOException $e) {
            error_log("Bulk media deletion failed: " . $e->getMessage());
            Response::error('Failed to bulk delete unused media.', 500);
        }
    }

    Response::error("Method {$method} not allowed for media resource.", 405);
};
