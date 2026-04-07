<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProcessedStripeEvent extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = 'event_id';

    protected $keyType = 'string';

    protected $fillable = [
        'event_id',
        'type',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'processed_at' => 'datetime',
        ];
    }
}
