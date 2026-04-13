<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MachinePing extends Model
{
    use HasUlids;

    public $timestamps = false;

    protected $fillable = [
        'id',
        'license_id',
        'machine_id',
        'os',
        'env',
        'os_version',
        'daemon_version',
        'ip_country',
        'last_seen_at',
    ];

    protected function casts(): array
    {
        return ['last_seen_at' => 'datetime'];
    }

    public function license(): BelongsTo
    {
        return $this->belongsTo(License::class);
    }
}
