<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // expires_at was originally `date`, truncating every renewal to
        // midnight and silently shaving hours off paid time. Widen to a
        // full timestamp so `max(expires_at, now())->addYear()` preserves
        // the customer's exact remaining period.
        Schema::table('licenses', function (Blueprint $table) {
            $table->timestamp('expires_at')->change();
        });
    }

    public function down(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            $table->date('expires_at')->change();
        });
    }
};
