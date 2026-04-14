<?php

return [
    'license_private_key' => env('DAEMON8_LICENSE_PRIVATE_KEY'),
    'license_key_v' => (int) env('DAEMON8_LICENSE_KEY_V', 1),
    'site_url' => env('SITE_URL', 'https://daemon8.ai'),
    'token_validity_hours' => (int) env('DAEMON8_TOKEN_VALIDITY_HOURS', 48),

    // Device reassignment rate limit. A user can deactivate a license from
    // the dashboard at most `reassignment_limit` times per rolling
    // `reassignment_window_days` day window. Prevents users from constantly
    // swapping one license between N devices instead of buying N licenses.
    'reassignment_limit' => 3,
    'reassignment_window_days' => 7,
];
