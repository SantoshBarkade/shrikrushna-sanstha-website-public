<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Access Denied: Tests can only be executed via CLI.');
}

require_once __DIR__ . '/../src/Response.php';
require_once __DIR__ . '/../src/Validate.php';
require_once __DIR__ . '/../src/Crud.php';
require_once __DIR__ . '/../src/PublicContent.php';

$passed = 0;
$failed = 0;

function p2Assert(bool $condition, string $label): void {
    global $passed, $failed;
    if ($condition) {
        $passed++;
    } else {
        $failed++;
        fwrite(STDERR, "FAIL: {$label}\n");
    }
}

class MockStmt extends PDOStatement {
    public string $sql;
    public array $boundParams = [];
    /** @var array<int, array<string, mixed>> */
    public array $rows;
    public bool $throwOnExecute;
    private int $cursor = 0;

    public function __construct(string $sql, array $rows = [], bool $throwOnExecute = false) {
        $this->sql = $sql;
        $this->rows = $rows;
        $this->throwOnExecute = $throwOnExecute;
    }

    #[\ReturnTypeWillChange]
    public function execute(?array $params = null): bool {
        if ($this->throwOnExecute) {
            throw new PDOException('Simulated DB execute failure');
        }
        if ($params !== null) {
            $this->boundParams = $params;
        }
        $this->cursor = 0;
        return true;
    }

    #[\ReturnTypeWillChange]
    public function fetch(int $mode = PDO::FETCH_DEFAULT, int $cursorOrientation = PDO::FETCH_ORI_NEXT, int $cursorOffset = 0): mixed {
        if ($this->cursor >= count($this->rows)) {
            return false;
        }
        return $this->rows[$this->cursor++];
    }

    #[\ReturnTypeWillChange]
    public function fetchAll(int $mode = PDO::FETCH_DEFAULT, mixed ...$args): array {
        return $this->rows;
    }

    #[\ReturnTypeWillChange]
    public function fetchColumn(int $column = 0): mixed {
        $row = $this->fetch();
        if (!is_array($row)) {
            return false;
        }
        $vals = array_values($row);
        return $vals[$column] ?? false;
    }
}

class RecordingPDO extends PDO {
    public array $queries = [];
    public int $txBegun = 0;
    public int $txCommitted = 0;
    public int $txRolledBack = 0;
    private bool $inTx = false;
    /** @var callable */
    private $responder;

    public function __construct(?callable $responder = null) {
        $this->responder = $responder ?? static fn(string $sql): array => [];
    }

    #[\ReturnTypeWillChange]
    public function beginTransaction(): bool {
        if ($this->inTx) {
            throw new PDOException('Already in transaction');
        }
        $this->inTx = true;
        $this->txBegun++;
        return true;
    }

    #[\ReturnTypeWillChange]
    public function commit(): bool {
        if (!$this->inTx) {
            throw new PDOException('No active transaction');
        }
        $this->inTx = false;
        $this->txCommitted++;
        return true;
    }

    #[\ReturnTypeWillChange]
    public function rollBack(): bool {
        if (!$this->inTx) {
            throw new PDOException('No active transaction');
        }
        $this->inTx = false;
        $this->txRolledBack++;
        return true;
    }

    #[\ReturnTypeWillChange]
    public function inTransaction(): bool {
        return $this->inTx;
    }

    #[\ReturnTypeWillChange]
    public function query(string $query, ?int $fetchMode = null, mixed ...$fetchModeArgs): PDOStatement|false {
        $this->queries[] = $query;
        $res = ($this->responder)($query);
        if ($res instanceof PDOStatement) {
            return $res;
        }
        return new MockStmt($query, is_array($res) ? $res : []);
    }

    #[\ReturnTypeWillChange]
    public function prepare(string $query, array $options = []): PDOStatement|false {
        $this->queries[] = $query;
        $res = ($this->responder)($query);
        if ($res instanceof PDOStatement) {
            return $res;
        }
        return new MockStmt($query, is_array($res) ? $res : []);
    }

    #[\ReturnTypeWillChange]
    public function lastInsertId(?string $name = null): string|false {
        return '101';
    }
}

function runPhpChild(string $phpBody): array {
    $tmp = tempnam(sys_get_temp_dir(), 'p2t_');
    file_put_contents($tmp, "<?php\n" . $phpBody . "\n");
    $descriptors = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];
    $proc = proc_open('"' . PHP_BINARY . '" "' . $tmp . '"', $descriptors, $pipes);
    fclose($pipes[0]);
    $stdout = stream_get_contents($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $code = proc_close($proc);
    @unlink($tmp);
    return ['code' => $code, 'stdout' => $stdout, 'stderr' => $stderr];
}

// ============================================================================
// 1. PublicContent.php: Parent published filtering on public vs admin preview
// ============================================================================
$publicPdo = new RecordingPDO(function (string $sql): array {
    if (stripos($sql, 'FROM gallery_photos') !== false && stripos($sql, 'ga.published = 1') !== false) {
        return [['id' => 'p-pub', 'album_id' => 'a-pub', 'published' => 1]];
    }
    if (stripos($sql, 'FROM page_sections') !== false && stripos($sql, 'sp.is_published = 1') !== false) {
        return [['id' => 10, 'page_slug' => 'about', 'section_key' => 'intro', 'is_published' => 1]];
    }
    return [];
});

$pubResult = PublicContent::getUnifiedContent($publicPdo, false);
$photoSqlPub = array_values(array_filter($publicPdo->queries, fn($q) => stripos($q, 'FROM gallery_photos') !== false));
$secSqlPub = array_values(array_filter($publicPdo->queries, fn($q) => stripos($q, 'FROM page_sections') !== false));

p2Assert(count($photoSqlPub) === 1 && stripos($photoSqlPub[0], 'ga.published = 1') !== false && stripos($photoSqlPub[0], 'LEFT JOIN gallery_albums ga') !== false,
    'PublicContent public mode joins gallery_albums and enforces ga.published = 1 on gallery_photos');
p2Assert(count($secSqlPub) === 1 && stripos($secSqlPub[0], 'sp.is_published = 1') !== false && stripos($secSqlPub[0], 'LEFT JOIN site_pages sp') !== false,
    'PublicContent public mode joins site_pages and enforces sp.is_published = 1 on page_sections');
p2Assert(count($pubResult['gallery']) === 1 && $pubResult['gallery'][0]['id'] === 'p-pub',
    'PublicContent public mode preserves filtered gallery photos');
p2Assert(count($pubResult['pageSections']) === 1 && $pubResult['pageSections'][0]['page_slug'] === 'about',
    'PublicContent public mode preserves filtered page sections');

$adminPdo = new RecordingPDO();
PublicContent::getUnifiedContent($adminPdo, true);
$photoSqlAdm = array_values(array_filter($adminPdo->queries, fn($q) => stripos($q, 'FROM gallery_photos') !== false));
$secSqlAdm = array_values(array_filter($adminPdo->queries, fn($q) => stripos($q, 'FROM page_sections') !== false));
p2Assert(count($photoSqlAdm) === 1 && stripos($photoSqlAdm[0], 'ga.published = 1') === false,
    'PublicContent admin preview mode includes unpublished album photos');
p2Assert(count($secSqlAdm) === 1 && stripos($secSqlAdm[0], 'sp.is_published = 1') === false,
    'PublicContent admin preview mode includes unpublished page sections');

// ============================================================================
// 2. gallery.php & page_sections.php public filtering
// ============================================================================
$galleryCfg = require __DIR__ . '/../resources/gallery.php';
p2Assert(isset($galleryCfg['public_where']) && stripos($galleryCfg['public_where'], 'ga.published = 1') !== false,
    'gallery.php defines public_where enforcing parent gallery_albums.published = 1');

$srcDir = var_export(realpath(__DIR__ . '/../src'), true);
$resDir = var_export(realpath(__DIR__ . '/../resources'), true);

$mockHelperPreamble = <<<'PHP'
class ChildMockStmt extends PDOStatement {
    public array $rows;
    private int $c = 0;
    public function __construct(array $rows = []) { $this->rows = $rows; }
    #[\ReturnTypeWillChange] public function execute(?array $params = null): bool { $this->c = 0; return true; }
    #[\ReturnTypeWillChange] public function fetch(int $m = PDO::FETCH_DEFAULT, int $o = 0, int $off = 0): mixed { return $this->rows[$this->c++] ?? false; }
    #[\ReturnTypeWillChange] public function fetchAll(int $m = PDO::FETCH_DEFAULT, mixed ...$a): array { return $this->rows; }
    #[\ReturnTypeWillChange] public function fetchColumn(int $c = 0): mixed { $r = $this->fetch(); return is_array($r) ? (array_values($r)[$c] ?? false) : false; }
}
class ChildPDO extends PDO {
    public array $queries = [];
    public int $begun = 0, $committed = 0, $rolled = 0;
    private bool $inTx = false;
    private $fn;
    public function __construct(?callable $fn = null) { $this->fn = $fn ?? fn($s) => []; }
    #[\ReturnTypeWillChange] public function beginTransaction(): bool { $this->inTx = true; $this->begun++; return true; }
    #[\ReturnTypeWillChange] public function commit(): bool { $this->inTx = false; $this->committed++; return true; }
    #[\ReturnTypeWillChange] public function rollBack(): bool { $this->inTx = false; $this->rolled++; return true; }
    #[\ReturnTypeWillChange] public function inTransaction(): bool { return $this->inTx; }
    #[\ReturnTypeWillChange] public function query(string $q, ?int $m = null, mixed ...$a): PDOStatement|false { $this->queries[] = $q; return new ChildMockStmt(($this->fn)($q)); }
    #[\ReturnTypeWillChange] public function prepare(string $q, array $o = []): PDOStatement|false { $this->queries[] = $q; return new ChildMockStmt(($this->fn)($q)); }
    #[\ReturnTypeWillChange] public function lastInsertId(?string $n = null): string|false { return '55'; }
}
PHP;

// Test page_sections.php public queries include sp.is_published = 1 across id, page_slug, and list
foreach ([['query' => []], ['query' => ['page_slug' => 'draft-page']], ['query' => ['id' => '99']]] as $idx => $case) {
    $qExport = var_export($case['query'], true);
    $res = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Validate.php';
require {$srcDir} . '/PublicContent.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => []);
register_shutdown_function(function() use (\$pdo) {
    fwrite(STDERR, 'QUERIES:' . json_encode(\$pdo->queries));
});
\$handler = require {$resDir} . '/page_sections.php';
\$handler(\$pdo, 'GET', false, [], {$qExport});
PHP
    );
    $jsonOut = json_decode($res['stdout'], true);
    p2Assert(is_array($jsonOut) && ($jsonOut['success'] ?? false) === true, "page_sections GET case {$idx} returns valid success JSON");
    p2Assert(preg_match('/sp\.is_published\s*=\s*1/', $res['stderr']) === 1 && stripos($res['stderr'], 'LEFT JOIN site_pages sp') !== false,
        "page_sections public GET case {$idx} enforces site_pages.is_published = 1");
}

// ============================================================================
// 3. Crud.php Transactions: Rollback on child failure & Commit on success
// ============================================================================

// 3a. Crud::update rolls back parent UPDATE when afterUpdate fails
$updRollback = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Crud.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => [['id' => 'evt-1', 'title_mr' => 'Orig']]);
register_shutdown_function(function() use (\$pdo) {
    fwrite(STDERR, "\nTX_STATS:" . json_encode(['begun' => \$pdo->begun, 'committed' => \$pdo->committed, 'rolled' => \$pdo->rolled, 'inTx' => \$pdo->inTransaction()]));
});
\$cfg = [
    'table' => 'events',
    'afterUpdate' => function(PDO \$db, array \$u, array \$p, array \$e): array {
        throw new PDOException('Simulated child event_photos failure');
    }
];
Crud::update(\$pdo, \$cfg, ['title_mr' => 'Updated'], ['id' => 'evt-1']);
PHP
);
preg_match('/TX_STATS:(\{[^\n]+\})/', $updRollback['stderr'], $updMatch);
$updTx = json_decode($updMatch[1] ?? '{}', true);
$updBody = json_decode($updRollback['stdout'], true);
p2Assert(($updTx['begun'] ?? 0) === 1 && ($updTx['rolled'] ?? 0) === 1 && ($updTx['committed'] ?? 0) === 0 && ($updTx['inTx'] ?? true) === false,
    'Crud::update rolls back transaction and leaves commit=0 when afterUpdate fails');
p2Assert(($updBody['success'] ?? true) === false, 'Crud::update returns error JSON on rollback');

// 3b. Crud::create rolls back INSERT when afterCreate fails
$creRollback = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Crud.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => [['id' => 'evt-new', 'title_mr' => 'New']]);
register_shutdown_function(function() use (\$pdo) {
    fwrite(STDERR, "\nTX_STATS:" . json_encode(['begun' => \$pdo->begun, 'committed' => \$pdo->committed, 'rolled' => \$pdo->rolled]));
});
\$cfg = [
    'table' => 'events',
    'afterCreate' => function(PDO \$db, array \$c, array \$p): array {
        throw new RuntimeException('Simulated child photo insert error');
    }
];
Crud::create(\$pdo, \$cfg, ['id' => 'evt-new', 'title_mr' => 'New']);
PHP
);
preg_match('/TX_STATS:(\{[^\n]+\})/', $creRollback['stderr'], $creMatch);
$creTx = json_decode($creMatch[1] ?? '{}', true);
p2Assert(($creTx['begun'] ?? 0) === 1 && ($creTx['rolled'] ?? 0) === 1 && ($creTx['committed'] ?? 0) === 0,
    'Crud::create rolls back transaction when afterCreate fails');

// 3c. Crud::delete rolls back DELETE when afterDelete fails
$delRollback = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Crud.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => [['id' => 'evt-1']]);
register_shutdown_function(function() use (\$pdo) {
    fwrite(STDERR, "\nTX_STATS:" . json_encode(['begun' => \$pdo->begun, 'committed' => \$pdo->committed, 'rolled' => \$pdo->rolled]));
});
\$cfg = [
    'table' => 'events',
    'afterDelete' => function(PDO \$db, string \$id): void {
        throw new PDOException('Simulated post-delete failure');
    }
];
Crud::delete(\$pdo, \$cfg, [], ['id' => 'evt-1']);
PHP
);
preg_match('/TX_STATS:(\{[^\n]+\})/', $delRollback['stderr'], $delMatch);
$delTx = json_decode($delMatch[1] ?? '{}', true);
p2Assert(($delTx['begun'] ?? 0) === 1 && ($delTx['rolled'] ?? 0) === 1 && ($delTx['committed'] ?? 0) === 0,
    'Crud::delete rolls back transaction when afterDelete fails');

// 3d. Crud::update commits transaction on clean success
$updCommit = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Crud.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => [['id' => 'evt-1', 'title_mr' => 'OK']]);
register_shutdown_function(function() use (\$pdo) {
    fwrite(STDERR, "\nTX_STATS:" . json_encode(['begun' => \$pdo->begun, 'committed' => \$pdo->committed, 'rolled' => \$pdo->rolled]));
});
\$cfg = ['table' => 'events'];
Crud::update(\$pdo, \$cfg, ['title_mr' => 'OK'], ['id' => 'evt-1']);
PHP
);
preg_match('/TX_STATS:(\{[^\n]+\})/', $updCommit['stderr'], $okMatch);
$okTx = json_decode($okMatch[1] ?? '{}', true);
$okBody = json_decode($updCommit['stdout'], true);
p2Assert(($okTx['begun'] ?? 0) === 1 && ($okTx['committed'] ?? 0) === 1 && ($okTx['rolled'] ?? 0) === 0 && ($okBody['success'] ?? false) === true,
    'Crud::update commits transaction once on success');

// 3e. Crud::list returns null (not full collection) when ?id= is missing, and rejects non-scalar filter_params
$listMissingId = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Crud.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => [['id' => 'a1'], ['id' => 'a2']]);
\$cfg = ['table' => 'gallery_photos'];
Crud::list(\$pdo, \$cfg, false, ['id' => 'nonexistent']);
PHP
);
$listMissingBody = json_decode($listMissingId['stdout'], true);
p2Assert(($listMissingBody['success'] ?? false) === true && array_key_exists('data', $listMissingBody) === false,
    'Crud::list returns no data array when specific requested ?id= does not match');

$listArrayParam = runPhpChild(<<<PHP
require {$srcDir} . '/Response.php';
require {$srcDir} . '/Crud.php';
{$mockHelperPreamble}
\$pdo = new ChildPDO(fn(\$s) => []);
\$cfg = ['table' => 'gallery_photos', 'filter_params' => ['album_id' => 'album_id']];
Crud::list(\$pdo, \$cfg, false, ['album_id' => ['nested']]);
PHP
);
$listArrBody = json_decode($listArrayParam['stdout'], true);
p2Assert(($listArrBody['success'] ?? true) === false && stripos((string)($listArrBody['message'] ?? ''), 'Invalid filter parameter') !== false,
    'Crud::list rejects non-scalar array query filter parameters cleanly');

// ============================================================================
// 4. auth_helper.php: Bearer Token Extraction Fallbacks (Apache/FastCGI)
// ============================================================================
$apiDir = var_export(__DIR__ . '/../api', true);
$validHex = str_repeat('a1b2c3d4', 8); // 64 hex chars
$authCases = [
    ['serverKey' => 'HTTP_AUTHORIZATION', 'header' => "Bearer {$validHex}", 'expected' => $validHex],
    ['serverKey' => 'REDIRECT_HTTP_AUTHORIZATION', 'header' => "Bearer {$validHex}", 'expected' => $validHex],
    ['serverKey' => 'Authorization', 'header' => "Bearer   {$validHex}", 'expected' => $validHex],
    ['serverKey' => 'REDIRECT_HTTP_AUTHORIZATION', 'header' => 'Bearer invalid_short', 'expected' => null],
];

foreach ($authCases as $idx => $case) {
    $keyExport = var_export($case['serverKey'], true);
    $hdrExport = var_export($case['header'], true);
    $authRes = runPhpChild(<<<PHP
unset(\$_SERVER['HTTP_AUTHORIZATION'], \$_SERVER['REDIRECT_HTTP_AUTHORIZATION'], \$_SERVER['Authorization']);
\$_SERVER[{$keyExport}] = {$hdrExport};
require {$apiDir} . '/auth_helper.php';
echo json_encode(['token' => getBearerToken()]);
PHP
    );
    $authJson = json_decode($authRes['stdout'], true);
    p2Assert(
        is_array($authJson) && array_key_exists('token', $authJson) && $authJson['token'] === $case['expected'],
        "getBearerToken case {$idx} ({$case['serverKey']}) returns expected token"
    );
}

echo "Phase2SecurityRegressionTest: {$passed} passed, {$failed} failed\n";
if ($failed > 0) {
    exit(1);
}
