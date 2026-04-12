<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            // Tracks when Stripe first reported a past_due status. Used to
            // enforce the 72-hour grace window: if past_due_since is set and
            // more than 72 hours have elapsed, the license is treated as expired.
            // Cleared on payment recovery (subscription returns to active).
            $table->timestamp('past_due_since')->nullable()->after('cancelled_at');
        });
    }

    public function down(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            $table->dropColumn('past_due_since');
        });
    }
};
