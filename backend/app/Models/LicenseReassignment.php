<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LicenseReassignment extends Model
{
    use HasUlids;

    public $timestamps = false;

    protected $fillable = [
        'id',
        'license_id',
        'machine_id',
        'reassigned_at',
    ];

    protected function casts(): array
    {
        return [
            'reassigned_at' => 'datetime',
        ];
    }

    public function license(): BelongsTo
    {
        return $this->belongsTo(License::class);
    }
}
