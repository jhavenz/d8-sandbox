@php
    $siteUrl = rtrim((string) config('daemon8.site_url'), '/');
    $wordmark = "{$siteUrl}/wordmark.png";
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify your Daemon8 email</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0D1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #E6EDF3;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #0D1117; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width: 560px; background-color: #111828; border: 1px solid rgba(88, 166, 255, 0.15); border-radius: 8px; overflow: hidden;">
                    <!-- Logo -->
                    <tr>
                        <td align="center" style="padding: 48px 40px 24px 40px;">
                            <img src="{{ $wordmark }}" alt="Daemon8" height="48" style="height: 48px; width: auto; display: block; border: 0;">
                        </td>
                    </tr>

                    <!-- Heading -->
                    <tr>
                        <td align="center" style="padding: 0 40px 16px 40px;">
                            <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #E6EDF3; line-height: 1.3;">
                                Verify your email
                            </h1>
                        </td>
                    </tr>

                    <!-- Body copy -->
                    <tr>
                        <td style="padding: 0 40px 32px 40px;">
                            <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #E6EDF3;">
                                {{ $name ? "Hi {$name}," : 'Hi,' }}
                            </p>
                            <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #E6EDF3;">
                                Confirm this is your email so you can purchase licenses and manage your Daemon8 subscription.
                            </p>
                            <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #8B949E;">
                                This link expires in 60 minutes.
                            </p>
                        </td>
                    </tr>

                    <!-- CTA button -->
                    <tr>
                        <td align="center" style="padding: 0 40px 40px 40px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="background-color: #58A6FF; border-radius: 6px;">
                                        <a href="{{ $url }}" style="display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 600; color: #0D1117; text-decoration: none; border-radius: 6px;">
                                            Verify Email
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Plain-text fallback link -->
                    <tr>
                        <td style="padding: 0 40px 32px 40px;">
                            <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 1.5; color: #8B949E;">
                                If the button doesn't work, copy this link into your browser:
                            </p>
                            <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #58A6FF; word-break: break-all;">
                                <a href="{{ $url }}" style="color: #58A6FF; text-decoration: none;">{{ $url }}</a>
                            </p>
                        </td>
                    </tr>

                    <!-- Divider -->
                    <tr>
                        <td style="padding: 0 40px;">
                            <div style="border-top: 1px solid rgba(88, 166, 255, 0.15); height: 1px; line-height: 1px;">&nbsp;</div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding: 24px 40px 40px 40px;">
                            <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 1.5; color: #8B949E;">
                                If you didn't create a Daemon8 account, you can safely ignore this email.
                            </p>
                            <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #8B949E;">
                                Daemon8 &middot; <a href="{{ $siteUrl }}" style="color: #8B949E; text-decoration: underline;">daemon8.ai</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
