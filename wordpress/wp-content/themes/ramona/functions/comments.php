<?php
function joints_comments($comment, $args, $depth)
{
    $GLOBALS['comment'] = $comment;
?>

    <li id="comment-<?php comment_ID(); ?>" <?php comment_class('panel'); ?> itemscope="itemscope" itemtype="https://schema.org/UserComments">
        <div>
            <!-- <div class="comment-avatar">
                <?php //if ($comment->user_id > 0) : 
                ?>
                    <?php //$author_image =  get_user_meta($comment->user_id, 'avatar', true); 
                    ?>
                    <img width="60" height="60" src="<?php //echo wp_get_attachment_image_url($author_image, 'thumbnail') 
                                                        ?>" alt="avatar-image">
                <?php //else : 
                ?>
                    <?php //echo get_avatar($comment, 60); 
                    ?>
                <?php //endif 
                ?>
            </div> -->
            <div class="comment-box">
                <div class="comment-meta flex space-between items-center">
                    <cite class="comment-author" itemprop="creator" itemscope="itemscope" itemtype="https://schema.org/Person">
                        <?php printf(__('%s', 'ramona'), get_comment_author_link()) ?>
                        <!-- <span class="says">می‌گوید</span> -->
                    </cite>
                    <time class="comment-published" datetime="<?php comment_time('Y-m-j'); ?>" title="<?php comment_time('l, j F, Y , g:i a'); ?>" itemprop="commentTime">
                        <?php comment_time('j F, Y'); ?>
                        <?php //echo human_time_diff(get_comment_time('U'), current_time('timestamp')) . ' پیش '; 
                        ?>
                    </time>
                </div>
                <div class="comment-content" itemprop="commentText">
                    <?php comment_text(); ?>
                </div>
            </div>
        </div>
        <div class="comment-footer">
            <div class="comment-reply">
                <a rel="nofollow" class="comment-reply-link" href="#comment-<?php comment_ID(); ?>" data-commentid="<?php comment_ID(); ?>" data-postid="<?php the_ID(); ?>" data-belowelement="comment-<?php comment_ID(); ?>" data-respondelement="respond">
                    <?php comment_reply_link(array_merge($args, array('depth' => $depth, 'max_depth' => $args['max_depth']))) ?>
                    <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/mail-reply.png'); ?>" alt="reply icon">
                </a>
            </div>
        </div>
        <!-- </li> is added by WordPress automatically -->
    <?php
}

function wpb_move_comment_field_to_bottom($fields)
{
    $comment_field = $fields['comment'];
    unset($fields['comment']);
    //print_r($fields);
    $fields['comment'] = $comment_field;
    return $fields;
}
add_filter('comment_form_fields', 'wpb_move_comment_field_to_bottom', 99, 1);
