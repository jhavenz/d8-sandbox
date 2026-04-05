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
        Schema::table('users', function (Blueprint $table) {
            $table->string('password')->nullable()->after('avatar_url');
            $table->timestamp('password_set_at')->nullable()->after('password');
        });

        // Migrate existing provider data to user_providers table
        Schema::create('user_providers', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('provider');
            $table->string('provider_id');
            $table->timestamps();

            $table->unique(['provider', 'provider_id']);
            $table->index('user_id');
        });

        // Copy existing provider data
        DB::table('users')->whereNotNull('provider')->orderBy('created_at')->each(function ($user) {
            DB::table('user_providers')->insert([
                'id' => (string) Str::ulid(),
                'user_id' => $user->id,
                'provider' => $user->provider,
                'provider_id' => $user->provider_id,
                'created_at' => $user->created_at,
                'updated_at' => $user->updated_at ?? $user->created_at,
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['provider', 'provider_id']);
            $table->dropColumn(['provider', 'provider_id']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('provider')->default('');
            $table->string('provider_id')->default('');
        });

        // Restore first provider per user
        DB::table('user_providers')
            ->orderBy('created_at')
            ->each(function ($provider) {
                DB::table('users')
                    ->where('id', $provider->user_id)
                    ->update([
                        'provider' => $provider->provider,
                        'provider_id' => $provider->provider_id,
                    ]);
            });

        Schema::table('users', function (Blueprint $table) {
            $table->unique(['provider', 'provider_id']);
        });

        Schema::dropIfExists('user_providers');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['password', 'password_set_at']);
        });
    }
};
