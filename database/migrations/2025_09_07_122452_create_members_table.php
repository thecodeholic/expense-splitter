<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('display_name');
            $table->string('session_key', 40);
            $table->timestamp('joined_at')->useCurrent();
            $table->timestamps();

            // Ensure display_name is unique within each group
            $table->unique(['group_id', 'display_name']);
            // Ensure one member per session per group
            $table->unique(['group_id', 'session_key']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('members');
    }
};
