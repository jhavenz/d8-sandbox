<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VerifyEvent extends Model
{
    use HasUlids;

    public $timestamps = false;

    protected $fillable = [
        'id',
        'license_id',
        'machine_id',
        'os',
        'os_version',
        'env',
        'daemon_version',
        'uptime_hours',
        'tool_calls_bucket',
        'active_sources',
        'extended',
        'ip',
        'browsers_used',
        'tool_call_breakdown',
        'ip_country',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'active_sources' => 'array',
            'browsers_used' => 'array',
            'tool_call_breakdown' => 'array',
            'extended' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function license(): BelongsTo
    {
        return $this->belongsTo(License::class);
    }
}
