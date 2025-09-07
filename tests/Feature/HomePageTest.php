<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('home page displays the group creation form with correct elements', function () {
    $page = visit('/')
        ->on()->desktop()
        ->inLightMode();

    // Check that the main heading "SplitWise" is visible
    $page->assertSee('SplitWise');

    // Check that the tagline is visible
    $page->assertSee('Split expenses effortlessly with friends and family');

    // Check that the "Create Your Group" section is visible
    $page->assertSee('Create Your Group');

    // Check that the instructional text is visible
    $page->assertSee('Start splitting expenses with your friends');

    // Check that the form elements are present
    $page->assertSee('Group Name');

    // Check that the "Create Group" button is visible
    $page->assertSee('Create Group');

    // Check that there are no JavaScript errors
    $page->assertNoJavascriptErrors();
});

test('home page form can be filled and submitted', function () {
    $page = visit('/')
        ->on()->desktop()
        ->inLightMode();

    // Fill in the group name
    $page->type('name', 'Test Group Name');

    // Submit the form
    $page->press('Create Group');

    // Wait for the form submission to complete
    $page->waitForText('Group Created Successfully!');

    // Check that the success message is displayed
    $page->assertSee('Group Created Successfully!');

    // Check that the share link section is visible
    $page->assertSee('Share Link');

    // Check that the "View Group" button is visible
    $page->assertSee('View Group');

    // Check that the "Create Another" button is visible
    $page->assertSee('Create Another');

    // Verify no JavaScript errors occurred during form submission
    $page->assertNoJavascriptErrors();
});

test('home page displays correctly in dark mode', function () {
    $page = visit('/')
        ->on()->desktop()
        ->inDarkMode();

    // Check that the main elements are still visible in dark mode
    $page->assertSee('SplitWise');
    $page->assertSee('Create Your Group');
    $page->assertSee('Group Name');
    $page->assertSee('Create Group');

    // Check that there are no JavaScript errors
    $page->assertNoJavascriptErrors();
});

test('home page displays correctly on mobile', function () {
    $page = visit('/')
        ->on()->mobile()
        ->inLightMode();

    // Check that the main elements are visible on mobile
    $page->assertSee('SplitWise');
    $page->assertSee('Create Your Group');
    $page->assertSee('Group Name');
    $page->assertSee('Create Group');

    // Check that there are no JavaScript errors
    $page->assertNoJavascriptErrors();
});

test('home page form validation works correctly', function () {
    $page = visit('/')
        ->on()->desktop()
        ->inLightMode();

    // Try to submit the form without filling in the group name
    $page->press('Create Group');

    // The form should not submit successfully without a name
    // (This depends on HTML5 validation or custom validation)
    // We can check that we're still on the same page
    $page->assertSee('Create Your Group');
    $page->assertSee('Group Name');

    // Check that there are no JavaScript errors
    $page->assertNoJavascriptErrors();
});
