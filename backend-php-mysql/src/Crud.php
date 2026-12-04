<?php
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Access Denied');
}

/**
 * Shrikrushna Sanskrutik va Gramin Vikas Sanstha
 * Generic CRUD Controller driven by declarative resource config.
 */

class Crud {
    /**
     * Handle incoming request using the resource configuration.
     */
    public static function handle(PDO $db, array $config, string $method, bool $isAdmin, array $payload, array $query): void {
        switch ($method) {
            case 'GET':
                self::list($db, $config, $isAdmin, $query);
                break;

            case 'POST':
                self::create($db, $config, $payload);
                break;

            case 'PUT':
                self::update($db, $config, $payload, $query);
                break;

            case 'DELETE':
                self::delete($db, $config, $payload, $query);
                break;

            default:
                Response::error("Method {$method} not allowed.", 405);
        }
    }

    /**
     * Retrieve listing of resource items.
     */
    public static function list(PDO $db, array $config, bool $isAdmin, array $query): void {
        $table = $config['table'];
        $cols = $config['select_columns'] ?? ['*'];
        $columnList = implode(', ', $cols);
        $orderBy = $config['order_by'] ?? 'id ASC';

        $whereParts = [];
        $params = [];

        if (!$isAdmin) {
            $pubCol = $config['published_column'] ?? 'published';
            $whereParts[] = "{$pubCol} = :is_pub";
            $params[':is_pub'] = 1;
            if (!empty($config['public_where'])) {
                $whereParts[] = '(' . $config['public_where'] . ')';
            }
        } elseif (isset($query['published'])) {
            if (!is_scalar($query['published'])) {
                Response::error('Invalid published parameter.', 400);
            }
            $pubCol = $config['published_column'] ?? 'published';
            $whereParts[] = "{$pubCol} = :is_pub";
            $params[':is_pub'] = (int)$query['published'];
        }

        if (!empty($config['filter_params']) && is_array($config['filter_params'])) {
            foreach ($config['filter_params'] as $paramName => $colName) {
                if (isset($query[$paramName]) && $query[$paramName] !== '') {
                    if (!is_scalar($query[$paramName])) {
                        Response::error("Invalid filter parameter: {$paramName}.", 400);
                    }
                    $whereParts[] = "{$colName} = :qp_{$paramName}";
                    $params[":qp_{$paramName}"] = (string)$query[$paramName];
                }
            }
        }

        $whereClause = !empty($whereParts) ? implode(' AND ', $whereParts) : '1=1';
        $sql = "SELECT {$columnList} FROM {$table} WHERE {$whereClause} ORDER BY {$orderBy}";

        try {
            $stmt = $db->prepare($sql);
            $stmt->execute($params);
            $data = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Cast numeric/boolean fields if configured
            if (!empty($config['casts'])) {
                foreach ($data as &$row) {
                    foreach ($config['casts'] as $field => $type) {
                        if (isset($row[$field])) {
                            if ($type === 'int') $row[$field] = (int)$row[$field];
                            elseif ($type === 'bool') $row[$field] = (bool)$row[$field];
                        }
                    }
                }
                unset($row);
            }

            if (!empty($config['afterFetch']) && is_callable($config['afterFetch'])) {
                $data = ($config['afterFetch'])($db, $data, $isAdmin);
            }

            // If single item ID / key / slug requested, filter strictly to that item (null when missing)
            $rawFilter = $query['id'] ?? ($query['key'] ?? ($query['slug'] ?? ''));
            $filterKey = is_scalar($rawFilter) ? trim((string)$rawFilter) : '';
            if ($filterKey !== '' && is_array($data)) {
                $matched = null;
                foreach ($data as $item) {
                    $itemId = $item['id'] ?? ($item['key_name'] ?? ($item['slug'] ?? ''));
                    if ((string)$itemId === $filterKey) {
                        $matched = $item;
                        break;
                    }
                }
                $data = $matched;
            }

            Response::success($data, null, 200, ['isAdminPreview' => $isAdmin]);
        } catch (PDOException $e) {
            error_log("Database error in Crud::list ({$table}): " . $e->getMessage());
            Response::error('Failed to load records from database.', 500);
        }
    }

    /**
     * Validates SQL column identifiers against strict alphanumeric/underscore format.
     */
    private static function validateColumnNames(array $cols, string $table, string $operation, string $clientErrorMessage): void {
        if (empty($cols)) {
            error_log("Security violation: Empty column list rejected in Crud::{$operation} on table '{$table}'");
            Response::error($clientErrorMessage, 400);
        }

        foreach ($cols as $col) {
            if (!preg_match('/^[A-Za-z0-9_]+$/', (string)$col)) {
                error_log("Security violation: Invalid column name '{$col}' rejected in Crud::{$operation} on table '{$table}'");
                Response::error($clientErrorMessage, 500);
            }
        }
    }

    /**
     * Create a new resource record.
     */
    public static function create(PDO $db, array $config, array $payload): void {
        if (!empty($config['handleCreate']) && is_callable($config['handleCreate'])) {
            ($config['handleCreate'])($db, $payload);
            return;
        }

        $table = $config['table'];

        // Invoke custom processor if defined
        $record = isset($config['beforeCreate'])
            ? ($config['beforeCreate'])($payload)
            : $payload;

        $cols = array_keys($record);
        self::validateColumnNames($cols, $table, 'create', 'Failed to save record in database.');

        $placeholders = array_map(fn($c) => ":{$c}", $cols);

        $sql = "INSERT INTO {$table} (" . implode(', ', $cols) . ") VALUES (" . implode(', ', $placeholders) . ")";
        $params = [];
        foreach ($record as $c => $val) {
            $params[":{$c}"] = $val;
        }

        $startedTx = false;
        try {
            if (!$db->inTransaction()) {
                $db->beginTransaction();
                $startedTx = true;
            }

            $stmt = $db->prepare($sql);
            $stmt->execute($params);

            $id = $record['id'] ?? $db->lastInsertId();
            $fetchStmt = $db->prepare("SELECT * FROM {$table} WHERE id = :id LIMIT 1");
            $fetchStmt->execute([':id' => $id]);
            $created = $fetchStmt->fetch(PDO::FETCH_ASSOC);

            if (!empty($config['casts']) && is_array($created)) {
                foreach ($config['casts'] as $field => $type) {
                    if (isset($created[$field])) {
                        if ($type === 'int') $created[$field] = (int)$created[$field];
                        elseif ($type === 'bool') $created[$field] = (bool)$created[$field];
                    }
                }
            }

            if (!empty($config['afterCreate']) && is_callable($config['afterCreate'])) {
                $created = ($config['afterCreate'])($db, $created, $payload);
            }

            if ($startedTx && $db->inTransaction()) {
                $db->commit();
            }

            $msg = $config['messages']['created'] ?? 'Record created successfully.';
            Response::success($created, $msg, 201);
        } catch (Throwable $e) {
            if ($startedTx && $db->inTransaction()) {
                $db->rollBack();
            }
            error_log("Database error in Crud::create ({$table}): " . $e->getMessage());
            Response::error('Failed to save record to database.', 500);
        }
    }

    /**
     * Update an existing resource record.
     */
    public static function update(PDO $db, array $config, array $payload, array $query): void {
        if (!empty($config['handleUpdate']) && is_callable($config['handleUpdate'])) {
            ($config['handleUpdate'])($db, $payload, $query);
            return;
        }

        $table = $config['table'];
        $id = trim((string)($query['id'] ?? ($payload['id'] ?? '')));

        if (empty($id)) {
            $idMsg = $config['messages']['id_required'] ?? 'Record ID is required.';
            Response::error($idMsg, 400);
        }

        $startedTx = false;
        try {
            $checkStmt = $db->prepare("SELECT * FROM {$table} WHERE id = :id LIMIT 1");
            $checkStmt->execute([':id' => $id]);
            $existing = $checkStmt->fetch(PDO::FETCH_ASSOC);

            if (!$existing) {
                $notFoundMsg = $config['messages']['not_found'] ?? 'Record not found.';
                Response::error($notFoundMsg, 404);
            }

            // Invoke custom processor if defined (before starting transaction so validation 400s exit cleanly)
            $record = isset($config['beforeUpdate'])
                ? ($config['beforeUpdate'])($payload, $existing)
                : $payload;

            // Remove id from update columns
            unset($record['id']);

            // Column-name guard: require non-empty columns matching /^[A-Za-z0-9_]+$/
            self::validateColumnNames(array_keys($record), $table, 'update', 'Failed to update record in database.');

            $setClauses = [];
            $params = [':id' => $id];
            foreach ($record as $col => $val) {
                $setClauses[] = "{$col} = :{$col}";
                $params[":{$col}"] = $val;
            }

            if (!$db->inTransaction()) {
                $db->beginTransaction();
                $startedTx = true;
            }

            $sql = "UPDATE {$table} SET " . implode(', ', $setClauses) . " WHERE id = :id";
            $upStmt = $db->prepare($sql);
            $upStmt->execute($params);

            $fetchStmt = $db->prepare("SELECT * FROM {$table} WHERE id = :id LIMIT 1");
            $fetchStmt->execute([':id' => $id]);
            $updated = $fetchStmt->fetch(PDO::FETCH_ASSOC);

            if (!empty($config['casts']) && is_array($updated)) {
                foreach ($config['casts'] as $field => $type) {
                    if (isset($updated[$field])) {
                        if ($type === 'int') $updated[$field] = (int)$updated[$field];
                        elseif ($type === 'bool') $updated[$field] = (bool)$updated[$field];
                    }
                }
            }

            if (!empty($config['afterUpdate']) && is_callable($config['afterUpdate'])) {
                $updated = ($config['afterUpdate'])($db, $updated, $payload, $existing);
            }

            if ($startedTx && $db->inTransaction()) {
                $db->commit();
            }

            $msg = $config['messages']['updated'] ?? 'Record updated successfully.';
            Response::success($updated, $msg, 200);
        } catch (Throwable $e) {
            if ($startedTx && $db->inTransaction()) {
                $db->rollBack();
            }
            error_log("Database error in Crud::update ({$table}): " . $e->getMessage());
            Response::error('Failed to update record in database.', 500);
        }
    }

    /**
     * Delete an existing resource record.
     */
    public static function delete(PDO $db, array $config, array $payload, array $query): void {
        $table = $config['table'];
        $id = trim((string)($query['id'] ?? ($payload['id'] ?? '')));

        if (empty($id)) {
            $idMsg = $config['messages']['id_required'] ?? 'Record ID is required.';
            Response::error($idMsg, 400);
        }

        $startedTx = false;
        try {
            $checkStmt = $db->prepare("SELECT id FROM {$table} WHERE id = :id LIMIT 1");
            $checkStmt->execute([':id' => $id]);
            if (!$checkStmt->fetch()) {
                $notFoundMsg = $config['messages']['not_found'] ?? 'Record not found.';
                Response::error($notFoundMsg, 404);
            }

            if (!$db->inTransaction()) {
                $db->beginTransaction();
                $startedTx = true;
            }

            if (!empty($config['beforeDelete']) && is_callable($config['beforeDelete'])) {
                ($config['beforeDelete'])($db, $id);
            }

            $delStmt = $db->prepare("DELETE FROM {$table} WHERE id = :id");
            $delStmt->execute([':id' => $id]);

            if (!empty($config['afterDelete']) && is_callable($config['afterDelete'])) {
                ($config['afterDelete'])($db, $id);
            }

            if ($startedTx && $db->inTransaction()) {
                $db->commit();
            }

            $extra = [];
            if (!empty($config['delete_returns_id'])) {
                $extra['deleted_id'] = $id;
            }

            $msg = $config['messages']['deleted'] ?? 'Record deleted successfully.';
            Response::success(null, $msg, 200, $extra);
        } catch (Throwable $e) {
            if ($startedTx && $db->inTransaction()) {
                $db->rollBack();
            }
            error_log("Database error in Crud::delete ({$table}): " . $e->getMessage());
            Response::error('Failed to delete record from database.', 500);
        }
    }
}
