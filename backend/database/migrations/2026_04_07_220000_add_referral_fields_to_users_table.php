<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        // Add columns as nullable first so existing rows don't violate NOT NULL.
        Schema::table('users', function (Blueprint $table) {
            $table->string('referral_code', 8)->nullable()->unique()->after('password_set_at');
            $table->char('referred_by_user_id', 26)->nullable()->after('referral_code');
            $table->string('stripe_customer_id', 64)->nullable()->after('referred_by_user_id');
            $table->timestamp('referral_discount_used_at')->nullable()->after('stripe_customer_id');

            $table->foreign('referred_by_user_id')->references('id')->on('users')->nullOnDelete();
        });

        // Backfill referral_code for all existing users.
        DB::table('users')->orderBy('id')->chunkById(200, function ($users) {
            foreach ($users as $user) {
                $code = null;
                do {
                    $code = strtoupper(Str::random(8));
                } while (DB::table('users')->where('referral_code', $code)->exists());

                DB::table('users')->where('id', $user->id)->update(['referral_code' => $code]);
            }
        });

        // Backfill stripe_customer_id from each user's most recent paid license.
        // Note: no table alias on UPDATE — SQLite does not support UPDATE with alias.
        // Correlated subquery using unqualified `users.id` works on both SQLite and Postgres.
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

        // Now safe to add NOT NULL constraint on referral_code.
        Schema::table('users', function (Blueprint $table) {
            $table->string('referral_code', 8)->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['referred_by_user_id']);
            $table->dropUnique(['referral_code']);
            $table->dropColumn([
                'referral_code',
                'referred_by_user_id',
                'stripe_customer_id',
                'referral_discount_used_at',
            ]);
        });
    }
};
