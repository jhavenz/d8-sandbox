<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'stripe_customer_id')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('stripe_customer_id', 64)->nullable()->after('password_set_at');
            });
        }

        DB::statement('
            UPDATE users
            SET stripe_customer_id = (
                SELECT l.stripe_customer_id
                FROM licenses l
                WHERE l.user_id = users.id
                  AND l.stripe_customer_id IS NOT NULL
                ORDER BY l.created_at DESC
                LIMIT 1
            )
            WHERE stripe_customer_id IS NULL
        ');
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('stripe_customer_id');
        });
    }
};
