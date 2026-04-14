<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Any license whose key starts with 'f_' is a free tier license.
        // The tier column defaulted to 'pro' when the column was added, so
        // pre-existing free licenses were misclassified. Correct them.
        DB::table('licenses')
            ->where('id', 'like', 'f_%')
            ->where('tier', '!=', 'free')
            ->update(['tier' => 'free']);
    }

    public function down(): void
    {
        // Not reversible — we don't want to re-misclassify free licenses.
    }
};
