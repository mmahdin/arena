<?php
if (post_password_required()) {
    return;
}
?>
<div id="comments" class="comments-area">
    <?php
    $comment_send = 'ثبت دیدگاه';
    $comment_reply = '';
    $comment_reply_to = '';
    $comment_author = 'نام';
    $comment_email = 'ایمیل';
    $comment_body = 'متن دیدگاه شما';
    $comment_cookies_1 = 'نام و ایمیل من برای ارسال دیدگاه‌های بعدی ذخیره شود.';
    $comment_before = '';
    $comment_cancel = 'لغو پاسخ';

    $comments_args = array(
        'fields' => array(
            'author' => '<p class="author-wrap"><input id="author" name="author" aria-required="true" placeholder="' . $comment_author . '"></input></p>',
            'email' => '<p class="email-wrap"><input id="email" name="email" placeholder="' . $comment_email . '"></input></p>',
            'cookies' => '',
        ),
        'label_submit' => __($comment_send),
        'title_reply' => __($comment_reply),
        'title_reply_to' => __($comment_reply_to),
        'cancel_reply_link' => __($comment_cancel),
        'comment_field' => '<p class="comment-wrap"><textarea name="comment" aria-required="true" placeholder="' . $comment_body . '"></textarea></p>',
        'comment_notes_before' => __($comment_before),
        // Remove "Text or HTML to be displayed after the set of comment fields".
        'comment_notes_after' => '',
        'id_submit' => __('comment-submit'),
    );
    ?>
    <?php comment_form($comments_args); ?>
    <?php if (have_comments()) : ?>
        <div class="comments-title margin-b-15">
            <span class="font-18 color-dark-blue font-w-700"> دیدگاه دیگران</span>
            <span class="font-12 color-gray-200">( <?php echo get_comments_number(); ?> مورد ) </span>
        </div>


        <ol class="comment-list">
            <?php wp_list_comments('style=ol&type=comment&callback=joints_comments'); ?>
        </ol>

        <?php if (get_comment_pages_count() > 1 && get_option('page_comments')) :  ?>
            <nav id="comment-nav-below" class="navigation comment-navigation" role="navigation">
                <h2 class="screen-reader-text"><?php esc_html_e('پیمایش نظر', 'ramona'); ?></h2>
                <div class="nav-links">

                    <div class="nav-previous"><?php previous_comments_link(esc_html__('نظرات قدیمی تر', 'ramona')); ?></div>
                    <div class="nav-next"><?php next_comments_link(esc_html__('نظرات جدیدتر', 'ramona')); ?></div>

                </div><!-- .nav-links -->
            </nav><!-- #comment-nav-below -->
        <?php endif;  ?>

    <?php endif; ?>

    <?php
    // If comments are closed and there are comments, let's leave a little note, shall we?
    if (!comments_open() && '0' != get_comments_number() && post_type_supports(get_post_type(), 'comments')) :
    ?>
        <p class="no-comments"><?php esc_html_e('نظرات بسته است', 'ramona'); ?></p>
    <?php endif; ?>



</div><!-- #comments -->