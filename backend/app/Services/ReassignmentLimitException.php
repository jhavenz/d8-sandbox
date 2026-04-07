<?php

namespace App\Services;

use RuntimeException;

class ReassignmentLimitException extends RuntimeException
{
    /**
     * @param  array{used:int,limit:int,window_days:int,next_available_at:string|null}  $status
     */
    public function __construct(public readonly array $status)
    {
        parent::__construct('reassignment limit reached');
    }
}
