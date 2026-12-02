<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Cross-table Media Reference Tracker
 */

/**
 * Exception thrown when a media reference scan cannot be completed safely.
 */
class MediaScanException extends RuntimeException {
    protected string $failedSource;
    protected string $operation;

    public function __construct(
        string $message,
        string $failedSource = 'unknown',
        string $operation = 'query',
        int $code = 0,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $code, $previous);
        $this->failedSource = $failedSource;
        $this->operation = $operation;
    }

    public function getFailedSource(): string {
        return $this->failedSource;
    }

    public function getOperation(): string {
        return $this->operation;
    }
}

/**
 * Explicit value object representing the outcome of a media reference scan.
 * Distinguishes between:
 * 1. Complete scan with references found
 * 2. Complete scan with no references found
 * 3. Incomplete / unavailable scan
 */
class MediaScanResult {
    private bool $isComplete;
    private array $references;
    private ?string $failedSource;
    private ?string $errorMessage;
    private ?Throwable $exception;

    public function __construct(
        bool $isComplete,
        array $references = [],
        ?string $failedSource = null,
        ?string $errorMessage = null,
        ?Throwable $exception = null
    ) {
        $this->isComplete = $isComplete;
        $this->references = $references;
        $this->failedSource = $failedSource;
        $this->errorMessage = $errorMessage;
        $this->exception = $exception;
    }

    public static function complete(array $references): self {
        return new self(true, $references);
    }

    public static function incomplete(string $failedSource, string $errorMessage, ?Throwable $exception = null): self {
        return new self(false, [], $failedSource, $errorMessage, $exception);
    }

    public function isComplete(): bool {
        return $this->isComplete;
    }

    public function hasReferences(): bool {
        if (!$this->isComplete) {
            throw new MediaScanException(
                "Cannot determine references on an incomplete media scan (source: " . ($this->failedSource ?? 'unknown') . ")",
                $this->failedSource ?? 'unknown',
                'inspection',
                0,
                $this->exception
            );
        }
        return count($this->references) > 0;
    }

    public function getReferences(): array {
        if (!$this->isComplete) {
            throw new MediaScanException(
                "Cannot retrieve references from an incomplete media scan (source: " . ($this->failedSource ?? 'unknown') . ")",
                $this->failedSource ?? 'unknown',
                'retrieval',
                0,
                $this->exception
            );
        }
        return $this->references;
    }

    public function getReferenceCount(): int {
        return count($this->getReferences());
    }

    public function getFailedSource(): ?string {
        return $this->failedSource;
    }

    public function getErrorMessage(): ?string {
        return $this->errorMessage;
    }

    public function getException(): ?Throwable {
        return $this->exception;
    }
}

class MediaHelper {
    /**
     * Configured list of required relational sources to inspect.
     * Each entry: [table, column, id_column, title_column]
     */
    public const REQUIRED_SOURCES = [
        ['officials', 'image_url', 'id', 'name_mr'],
        ['initiatives', 'image_url', 'id', 'title_mr'],
        ['initiative_photos', 'image_url', 'id', 'caption_mr'],
        ['gallery_albums', 'cover_image_url', 'id', 'title_mr'],
        ['gallery_photos', 'image_url', 'id', 'caption_mr'],
        ['events', 'cover_image_url', 'id', 'title_mr'],
        ['event_photos', 'image_url', 'id', 'caption_mr'],
        ['reports', 'pdf_url', 'id', 'title_mr'],
        ['reports', 'cover_image_url', 'id', 'title_mr'],
        ['reports', 'file_path', 'id', 'title_mr'],
        ['page_sections', 'image_url', 'id', 'title_mr'],
        ['announcements', 'cover_image_url', 'id', 'title_mr'],
        ['government_schemes', 'cover_image_url', 'id', 'title_mr'],
        ['videos', 'video_url', 'id', 'title_mr'],
        ['videos', 'thumbnail_url', 'id', 'title_mr']
    ];

    /**
     * Validates media file identity components (file_name and file_path).
     * Rejects traversal components, unexpected path separators, null bytes,
     * empty/whitespace inputs, and malformed paths without silent normalization.
     *
     * @return string|null Error description on failure, or null if valid.
     */
    public static function validateMediaIdentity(string $fileName, string $filePath): ?string {
        $trimmedName = trim($fileName);
        $trimmedPath = trim($filePath);

        // 1. Both file_name and file_path must be non-empty strings
        if ($trimmedName === '') {
            return "Media file_name must not be empty or whitespace-only.";
        }
        if ($trimmedPath === '') {
            return "Media file_path must not be empty or whitespace-only.";
        }

        // 2. Reject null bytes in either field
        if (str_contains($fileName, "\0") || str_contains($filePath, "\0")) {
            return "Media identity contains forbidden null bytes.";
        }

        // 3. UTF-8 encoding verification
        if (!mb_check_encoding($fileName, 'UTF-8') || !mb_check_encoding($filePath, 'UTF-8')) {
            return "Media identity contains invalid UTF-8 encoding.";
        }

        // 4. Reject forbidden control characters (ASCII 0x00-0x1F and 0x7F)
        if (preg_match('/[\x00-\x1f\x7f]/', $fileName) || preg_match('/[\x00-\x1f\x7f]/', $filePath)) {
            return "Media identity contains forbidden control characters.";
        }

        // 5. Explicit validation for file_name:
        //    Must be a single-segment filename.
        //    Must NOT contain path separators (/ or \).
        //    Must NOT contain directory traversal (..).
        //    Must NOT be '.' or '..' alone.
        //    Must NOT contain drive letter prefixes (e.g. C:).
        if (str_contains($trimmedName, '/') || str_contains($trimmedName, '\\')) {
            return "Media file_name must not contain path separators.";
        }
        if (str_contains($trimmedName, '..') || $trimmedName === '.' || $trimmedName === '..') {
            return "Media file_name must not contain directory traversal sequences.";
        }
        if (preg_match('/^[a-zA-Z]:/', $trimmedName)) {
            return "Media file_name must not contain drive letter prefixes.";
        }

        // 6. Explicit validation for file_path:
        //    Must NOT contain directory traversal (..) anywhere.
        if (str_contains($trimmedPath, '..')) {
            return "Media file_path must not contain directory traversal sequences.";
        }

        //    Must NOT be an OS absolute filesystem path (e.g. C:\... or /etc/...)
        if (preg_match('/^[a-zA-Z]:[\\\\\/]/', $trimmedPath)) {
            return "Media file_path must not be an OS filesystem path with drive letter.";
        }
        if (preg_match('#^/(?:etc|proc|sys|var|usr|bin|sbin|root|home|dev|tmp|opt)(?:/|$)#i', $trimmedPath)) {
            return "Media file_path must not target protected OS root directories.";
        }

        return null;
    }

    /**
     * Confirms that a target file path is strictly contained within the resolved uploads root.
     * Prevents sibling directory prefix collision (e.g. uploads_backup), path traversal,
     * symlink escapes, and directory deletion.
     *
     * @param string|null $targetFile Path to the physical file.
     * @param string|null $uploadsRoot Path to the uploads directory.
     * @return bool True if target is a file strictly within uploads directory.
     */
    public static function isPathWithinUploads(?string $targetFile, ?string $uploadsRoot): bool {
        if ($targetFile === null || $uploadsRoot === null || $targetFile === '' || $uploadsRoot === '') {
            return false;
        }

        $realRoot = realpath($uploadsRoot);
        if (!$realRoot || !is_dir($realRoot)) {
            return false;
        }

        $realTarget = realpath($targetFile);
        if (!$realTarget || !is_file($realTarget)) {
            return false;
        }

        $normRoot = rtrim(str_replace('\\', '/', $realRoot), '/');
        $normTarget = str_replace('\\', '/', $realTarget);

        $isWindows = DIRECTORY_SEPARATOR === '\\';
        $rootPrefix = ($isWindows ? strtolower($normRoot) : $normRoot) . '/';
        $targetCheck = $isWindows ? strtolower($normTarget) : $normTarget;

        return str_starts_with($targetCheck, $rootPrefix) && $normTarget !== $normRoot;
    }

    /**
     * Executes a fail-closed scan across all configured database reference sources.
     * Returns a MediaScanResult explicitly indicating completeness and findings.
     */
    public static function scan(
        PDO $db,
        string $fileName,
        string $filePath,
        ?string $excludeTable = null,
        $excludeId = null
    ): MediaScanResult {
        $validationError = self::validateMediaIdentity($fileName, $filePath);
        if ($validationError !== null) {
            error_log("MediaHelper input validation error: {$validationError}");
            return MediaScanResult::incomplete(
                'input',
                $validationError,
                new InvalidArgumentException($validationError)
            );
        }

        $fn = trim($fileName);
        $references = [];

        foreach (self::REQUIRED_SOURCES as [$table, $col, $idCol, $titleCol]) {
            $sourceDesc = "{$table}.{$col}";
            try {
                $sql = "SELECT {$idCol} AS id, {$titleCol} AS title FROM {$table} WHERE {$col} LIKE :pat";
                if ($excludeTable === $table && $excludeId !== null) {
                    $sql .= " AND {$idCol} != :exId";
                }
                $stmt = $db->prepare($sql);
                $params = [':pat' => '%' . $fn . '%'];
                if ($excludeTable === $table && $excludeId !== null) {
                    $params[':exId'] = $excludeId;
                }
                $stmt->execute($params);
                while ($r = $stmt->fetch(PDO::FETCH_ASSOC)) {
                    $references[] = [
                        'table'   => $table,
                        'column'  => $col,
                        'id'      => $r['id'],
                        'title'   => $r['title'] ?: "Record #{$r['id']}"
                    ];
                }
            } catch (PDOException $e) {
                error_log("MediaHelper reference scan failed at source [{$sourceDesc}]: " . $e->getMessage());
                return MediaScanResult::incomplete($sourceDesc, "Query execution failed for {$sourceDesc}", $e);
            } catch (Throwable $e) {
                error_log("MediaHelper reference scan unexpected error at source [{$sourceDesc}]: " . $e->getMessage());
                return MediaScanResult::incomplete($sourceDesc, "Unexpected error scanning {$sourceDesc}", $e);
            }
        }

        // Check site_settings (value_mr and value_en LIKE the file name)
        try {
            $sqlSettings = "SELECT key_name AS id, COALESCE(NULLIF(description, ''), key_name) AS title
                            FROM site_settings 
                            WHERE (value_mr LIKE :pat1 OR value_en LIKE :pat2)";
            if ($excludeTable === 'site_settings' && $excludeId !== null) {
                $sqlSettings .= " AND key_name != :exId";
            }
            $stmtSettings = $db->prepare($sqlSettings);
            $pattern = '%' . $fn . '%';
            $paramsSettings = [':pat1' => $pattern, ':pat2' => $pattern];
            if ($excludeTable === 'site_settings' && $excludeId !== null) {
                $paramsSettings[':exId'] = $excludeId;
            }
            $stmtSettings->execute($paramsSettings);
            while ($r = $stmtSettings->fetch(PDO::FETCH_ASSOC)) {
                $references[] = [
                    'table'   => 'site_settings',
                    'column'  => 'value',
                    'id'      => $r['id'],
                    'title'   => $r['title'] ?: (string)$r['id']
                ];
            }
        } catch (PDOException $e) {
            error_log("MediaHelper reference scan failed at source [site_settings]: " . $e->getMessage());
            return MediaScanResult::incomplete('site_settings', "Query execution failed for site_settings", $e);
        } catch (Throwable $e) {
            error_log("MediaHelper reference scan unexpected error at source [site_settings]: " . $e->getMessage());
            return MediaScanResult::incomplete('site_settings', "Unexpected error scanning site_settings", $e);
        }

        return MediaScanResult::complete($references);
    }

    /**
     * Identifies all database records across content tables that store this file.
     * Throws MediaScanException if any required source query fails.
     *
     * @throws MediaScanException
     */
    public static function getReferences(
        PDO $db,
        string $fileName,
        string $filePath,
        ?string $excludeTable = null,
        $excludeId = null
    ): array {
        $result = self::scan($db, $fileName, $filePath, $excludeTable, $excludeId);
        if (!$result->isComplete()) {
            throw new MediaScanException(
                "Media reference scan incomplete: " . ($result->getErrorMessage() ?? "unknown error"),
                $result->getFailedSource() ?? 'unknown',
                'scan',
                0,
                $result->getException()
            );
        }
        return $result->getReferences();
    }
}
