<?php
/*
  vision content: we have 1 section in this content
  and we will show four boxes with flexbox
  and each vision box has it's own image and text
*/
?>
<section class="container-fluid content-vision">
  <div class="container">
    <section class="vision-section pad-t-50 pad-b-50">
      <h3>چشم انداز رامونا</h3>
      <!-- visions wrapper -->
      <div class="visions-wrapper flex space-between flex-wrap items-center">
        <!-- vision -->
        <div class="vision relative">
          <div class="vision-image responsive-img">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/vision-1.png" alt="vision image">
          </div>
          <div class="vision-text">
            <span>
              کلینیک روانشناسی
            </span>
          </div>
        </div>
        <!-- vision -->
        <div class="vision relative">
          <div class="vision-image responsive-img">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/vision-2.png" alt="vision image">
          </div>
          <div class="vision-text">
            <span>
              ترویج فرهنگ فرزند‌پذیری
            </span>
          </div>
        </div>
        <!-- vision -->
        <div class="vision relative">
          <div class="vision-image responsive-img">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/vision-3.png" alt="vision image">
          </div>
          <div class="vision-text">
            <span>
              تاسیس آموزشگاه
            </span>
          </div>
        </div>
        <!-- vision -->
        <div class="vision relative">
          <div class="vision-image responsive-img">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/vision-4.png" alt="vision image">
          </div>
          <div class="vision-text">
            <span>
              احداث بیمارستان
            </span>
          </div>
        </div>
      </div>
  </div>
</section>