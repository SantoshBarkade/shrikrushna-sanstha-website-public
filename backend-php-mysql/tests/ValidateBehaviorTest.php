<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Access Denied: Tests can only be executed via CLI.');
}

require_once __DIR__ . '/../src/Response.php';
require_once __DIR__ . '/../src/Validate.php';

$passed = 0;
$failed = 0;

function assertCheck(bool $condition, string $label): void {
    global $passed, $failed;
    if ($condition) {
        $passed++;
    } else {
        $failed++;
        fwrite(STDERR, "FAIL: {$label}\n");
    }
}

// 1. Validate::externalHttpsUrl
assertCheck(Validate::externalHttpsUrl('https://sjsa.maharashtra.gov.in/scheme?id=12'), 'accepts valid gov.in HTTPS URL');
assertCheck(!Validate::externalHttpsUrl('http://example.com/scheme'), 'rejects HTTP URL by default');
assertCheck(Validate::externalHttpsUrl('http://example.com/scheme', 500, true), 'allows HTTP when allowHttp=true');
assertCheck(!Validate::externalHttpsUrl('https://wrong'), 'rejects single-label host https://wrong');
assertCheck(!Validate::externalHttpsUrl('htp://wrong-link'), 'rejects misspelled scheme htp://');
assertCheck(!Validate::externalHttpsUrl('https://exa mple.com'), 'rejects whitespace in URL');
assertCheck(!Validate::externalHttpsUrl('javascript:alert(1)'), 'rejects javascript URI');
assertCheck(!Validate::externalHttpsUrl('https://example.com/' . str_repeat('a', 500), 500), 'rejects URL exceeding maxLength');

// 2. Validate::imageUrl & Validate::thumbnailUrl
$validImages = [
    'https://cdn.example.org/banner.jpg',
    '/backend-php-mysql/uploads/general/photo_1.webp',
    'uploads/general/cover_1.jpg',
    '/backend-php-mysql/uploads/schemes/scheme_a.jpg',
    '/backend-php-mysql/uploads/government_schemes/gov_1.png',
    'uploads/events/img-2.png',
    'uploads/gallery/img_3.gif',
];
foreach ($validImages as $img) {
    assertCheck(Validate::imageUrl($img), "imageUrl accepts {$img}");
    assertCheck(Validate::thumbnailUrl($img), "thumbnailUrl accepts {$img}");
}

$invalidImages = [
    '',
    'https://wrong/photo.jpg',
    'http://example.com/photo.jpg',
    'https://example.org/evil.svg',
    'https://example.org/evil.svgz',
    'uploads/gallery/vector.svgz',
    'https://example.org/shell.php',
    'data:image/png;base64,iVBORw0KGgo=',
    '/backend-php-mysql/uploads/evil/hack.png',
    '/backend-php-mysql/uploads/general/doc.pdf',
    '../uploads/events/hack.png',
    'uploads/events/hack.jpg?v=1',
    '//evil.example/uploads/gallery/photo.jpg',
    '//evil.example/backend-php-mysql/uploads/gallery/photo.jpg',
    '//127.0.0.1/uploads/gallery/photo.jpg',
    '///uploads/gallery/photo.jpg',
    'https://example.org/evil.svg/',
    'https://example.org/shell.php/',
    'https://example.org/shell.php/fake.jpg',
    '//evil.example/uploads/gallery/gal_1.png#ok',
    'user:pass@cdn.example.org/cover.jpg',
    '//user:pass@cdn.example.org/cover.jpg',
    'example.org:8080/uploads/general/cover.jpg',
    'localhost:8080/uploads/general/cover.jpg',
    'https://cdn.example.org/cover img.jpg',
    'uploads/general/cover img.jpg',
    'https://cdn.example.org/a.jpg?q=foo"bar',
    "https://cdn.example.org/a.jpg#frag'x",
    'https://cdn.example.org/a<b.jpg',
    'uploads/general/cover"1.jpg',
];
foreach ($invalidImages as $img) {
    assertCheck(!Validate::imageUrl($img), "imageUrl rejects {$img}");
    assertCheck(!Validate::thumbnailUrl($img), "thumbnailUrl rejects {$img}");
}

// 3. Validate::pdfUrl
assertCheck(Validate::pdfUrl(''), 'pdfUrl allows empty string placeholder');
assertCheck(Validate::pdfUrl('#'), 'pdfUrl allows # placeholder');
assertCheck(Validate::pdfUrl('https://example.gov.in/annual-report.pdf'), 'pdfUrl accepts HTTPS PDF');
assertCheck(Validate::pdfUrl('/backend-php-mysql/uploads/general/doc_1.pdf'), 'pdfUrl accepts uploads/general PDF');
assertCheck(Validate::pdfUrl('/backend-php-mysql/uploads/reports/annual_2025.pdf'), 'pdfUrl accepts uploads/reports PDF');
assertCheck(Validate::pdfUrl('uploads/schemes/gr_2026.pdf'), 'pdfUrl accepts uploads/schemes PDF');
assertCheck(Validate::pdfUrl('uploads/government_schemes/gr.pdf'), 'pdfUrl accepts uploads/government_schemes PDF');
assertCheck(!Validate::pdfUrl('https://wrong/report.pdf'), 'pdfUrl rejects single-label host');
assertCheck(!Validate::pdfUrl('http://example.gov.in/report.pdf'), 'pdfUrl rejects HTTP PDF link');
assertCheck(!Validate::pdfUrl('/backend-php-mysql/uploads/events/photo.pdf'), 'pdfUrl rejects disallowed upload folder');
assertCheck(!Validate::pdfUrl('/backend-php-mysql/uploads/general/bad.exe'), 'pdfUrl rejects .exe');
assertCheck(!Validate::pdfUrl('../uploads/reports/hack.pdf'), 'pdfUrl rejects path traversal');
assertCheck(!Validate::pdfUrl('//evil.example/uploads/reports/hack.pdf'), 'pdfUrl rejects protocol-relative URL');
assertCheck(!Validate::pdfUrl('//evil.example/backend-php-mysql/uploads/reports/hack.pdf'), 'pdfUrl rejects protocol-relative backend path');

// 4. Validate::email & Validate::phone
assertCheck(Validate::email('contact@shrikrushnasanstha.org'), 'email accepts standard address');
assertCheck(!Validate::email('bad@'), 'email rejects incomplete address');
assertCheck(!Validate::email('bad @example.com'), 'email rejects spaces');
assertCheck(!Validate::email(str_repeat('a', 145) . '@example.com', 150), 'email rejects >150 chars');

assertCheck(Validate::phone('+91 99235 12482'), 'phone accepts spaced Indian number');
assertCheck(Validate::phone('02435-221122'), 'phone accepts landline format');
assertCheck(!Validate::phone('123456'), 'phone rejects fewer than 7 digits');
assertCheck(!Validate::phone('1234567890123456'), 'phone rejects more than 15 digits');
assertCheck(!Validate::phone('98765abc10'), 'phone rejects letters');

// 5. Validate::dateYmd & Validate::nonNegativeInt
assertCheck(Validate::dateYmd('2024-02-29'), 'dateYmd accepts leap day 2024-02-29');
assertCheck(Validate::dateYmd('2026-04-15'), 'dateYmd accepts 2026-04-15');
assertCheck(!Validate::dateYmd('2025-02-29'), 'dateYmd rejects non-leap 2025-02-29');
assertCheck(!Validate::dateYmd('2026-13-01'), 'dateYmd rejects month 13');
assertCheck(!Validate::dateYmd('15-04-2026'), 'dateYmd rejects DD-MM-YYYY');
assertCheck(!Validate::dateYmd('not-a-date'), 'dateYmd rejects arbitrary text');

assertCheck(Validate::nonNegativeInt(0) === 0, 'nonNegativeInt accepts 0');
assertCheck(Validate::nonNegativeInt('42') === 42, 'nonNegativeInt parses string "42"');
assertCheck(Validate::nonNegativeInt(null) === null, 'nonNegativeInt rejects null');
assertCheck(Validate::nonNegativeInt('') === null, 'nonNegativeInt rejects empty string');
assertCheck(Validate::nonNegativeInt(-1) === null, 'nonNegativeInt rejects negative int');
assertCheck(Validate::nonNegativeInt('-5') === null, 'nonNegativeInt rejects negative numeric string');
assertCheck(Validate::nonNegativeInt('1.5') === null, 'nonNegativeInt rejects decimal');
assertCheck(Validate::nonNegativeInt('abc') === null, 'nonNegativeInt rejects non-numeric text');
assertCheck(Validate::nonNegativeInt(true) === null, 'nonNegativeInt rejects boolean');
assertCheck(Validate::nonNegativeInt(100001) === null, 'nonNegativeInt rejects > max');

// 6. Validate::videoUrl
$ytWatch = Validate::videoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
assertCheck($ytWatch['isValid'] === true && ($ytWatch['videoId'] ?? '') === 'dQw4w9WgXcQ', 'videoUrl accepts YouTube watch link');

$ytShort = Validate::videoUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ');
assertCheck($ytShort['isValid'] === true && ($ytShort['videoId'] ?? '') === 'dQw4w9WgXcQ', 'videoUrl accepts YouTube shorts link');

$ytBe = Validate::videoUrl('https://youtu.be/dQw4w9WgXcQ');
assertCheck($ytBe['isValid'] === true && ($ytBe['videoId'] ?? '') === 'dQw4w9WgXcQ', 'videoUrl accepts youtu.be link');

$directHttps = Validate::videoUrl('https://cdn.example.org/videos/showcase.mp4');
assertCheck($directHttps['isValid'] === true && ($directHttps['source'] ?? '') === 'direct', 'videoUrl accepts direct HTTPS .mp4 link');

$localMp4 = Validate::videoUrl('/backend-php-mysql/uploads/videos/0123456789abcdef0123456789abcdef.mp4');
assertCheck($localMp4['isValid'] === true && ($localMp4['source'] ?? '') === 'direct', 'videoUrl accepts uploaded server .mp4 path');

assertCheck(Validate::videoUrl('http://cdn.example.org/demo.mp4')['isValid'] === false, 'videoUrl rejects HTTP direct video');
assertCheck(Validate::videoUrl('https://www.youtube.com/watch?v=short')['isValid'] === false, 'videoUrl rejects invalid YouTube video ID');
assertCheck(Validate::videoUrl('https://example.org/page.html')['isValid'] === false, 'videoUrl rejects non-video extension');
assertCheck(Validate::videoUrl('../uploads/videos/0123456789abcdef0123456789abcdef.mp4')['isValid'] === false, 'videoUrl rejects traversal');
assertCheck(Validate::videoUrl('//evil.example/uploads/videos/0123456789abcdef0123456789abcdef.mp4')['isValid'] === false, 'videoUrl rejects protocol-relative URL');
assertCheck(Validate::videoUrl('https://wrong/uploads/videos/0123456789abcdef0123456789abcdef.mp4')['isValid'] === false, 'videoUrl rejects invalid single-label host on video URL');

echo "ValidateBehaviorTest: {$passed} passed, {$failed} failed\n";
if ($failed > 0) {
    exit(1);
}
