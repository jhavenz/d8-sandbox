<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            // Idempotency guard for the 48-hour expiry warning email.
            // Set when the warning fires; cleared on subscription renewal so the
            // next expiry cycle can trigger a fresh warning.
            $table->timestamp('expiry_warning_sent_at')->nullable()->after('past_due_since');
        });
    }

    public function down(): void
    {
        Schema::table('licenses', function (Blueprint $table) {
            $table->dropColumn('expiry_warning_sent_at');
        });
    }
};
