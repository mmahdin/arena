<?php
add_action('admin_menu', 'my_setting_menu');
function my_setting_menu()
{
  add_menu_page('تنظیمات', 'تنظیمات قالب', 'edit_others_posts', 'Setting', 'my_setting_options', 'dashicons-admin-generic');
}
function my_setting_options()
{
?>
  <div class="setting wrap">
    <div class="setting-admin-container">
      <h1>تـنـظیمات </h1>
      <div>
        <form method="post">
          <div class="setting-field-box">
            <label for="setting-minute" class="show pad-b10">دقیقه</label>
            <input type="text" id="setting-minute" name="setting_minute" class="container-fluid" value="<?php echo get_option('setting_minute'); ?>" />
          </div>
          <div class="setting-field-box">
            <label for="setting-baby" class="show pad-b10">کودک</label>
            <input type="text" id="setting-baby" name="setting_baby" class="container-fluid" value="<?php echo get_option('setting_baby'); ?>" />
          </div>
          <div class="setting-field-box">
            <label for="setting-family" class="show pad-b10">خانواده</label>
            <input type="text" id="setting-family" name="setting_family" class="container-fluid" value="<?php echo get_option('setting_family'); ?>" />
          </div>
          <div class="button-div">
            <?php submit_button(); ?>
          </div>
        </form>
      </div>
    </div>
  </div>

  <style>
    .setting-field-box {
      padding: 10px;
    }

    .setting-field-box label {
      display: block;
    }

    .button-div p.submit {
      margin: 0;
      padding: 10px;
    }
  </style>

<?php }
add_action('admin_menu', 'rss_add_admin');
function rss_add_admin()
{
  if (isset($_REQUEST['setting_minute'])) {
    update_option('setting_minute', $_REQUEST['setting_minute']);
  }
  if (isset($_REQUEST['setting_baby'])) {
    update_option('setting_baby', $_REQUEST['setting_baby']);
  }
  if (isset($_REQUEST['setting_family'])) {
    update_option('setting_family', $_REQUEST['setting_family']);
  }
}
