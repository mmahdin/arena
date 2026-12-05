<?php
function admin_init()
{
  global $current_user;
  add_meta_box("workshops_meta", "تنظیمات کارگاه ها", "workshops_meta", array("workshops"), 'normal', "high");
}
add_action("admin_init", "admin_init");

function workshops_meta()
{
  global $post;
  $hold_date = get_post_meta($post->ID, 'hold_date', true);
  $teacher = get_post_meta($post->ID, 'teacher', true);
  $location = get_post_meta($post->ID, 'location', true);
  $course_number = get_post_meta($post->ID, 'course_number', true);
?>
  <div>
    <div style="padding:20px">
      تاریخ برگزاری :
      <input name="hold_date" value="<?php echo $hold_date; ?>" style="width:100%" ?>
    </div>
    <div style="padding:20px">
      مدرس :
      <input name="teacher" value="<?php echo $teacher; ?>" style="width:100%" ?>
    </div>
    <div style="padding:20px">
      مکان :
      <input name="location" value="<?php echo $location; ?>" style="width:100%" ?>
    </div>
    <div style="padding:20px">
      شماره ی دوره :
      <input name="course_number" value="<?php echo $course_number; ?>" style="width:100%" ?>
    </div>
  </div>
<?php
}

function save_details($post_id)
{
  global $post;

  if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE)
    return $post_id;
  if (!empty($_POST["wps_subtitle"])) {
    update_post_meta($post->ID, "wps_subtitle", $_POST["wps_subtitle"]);
  } else {
    delete_post_meta($post->ID, "wps_subtitle");
  }
  if (!empty($_POST["hold_date"])) {
    update_post_meta($post->ID, "hold_date", $_POST["hold_date"]);
  }
  if (!empty($_POST["teacher"])) {
    update_post_meta($post->ID, "teacher", $_POST["teacher"]);
  }
  if (!empty($_POST["location"])) {
    update_post_meta($post->ID, "location", $_POST["location"]);
  }
  if (!empty($_POST["course_number"])) {
    update_post_meta($post->ID, "course_number", $_POST["course_number"]);
  }
}
add_action('save_post', 'save_details');
