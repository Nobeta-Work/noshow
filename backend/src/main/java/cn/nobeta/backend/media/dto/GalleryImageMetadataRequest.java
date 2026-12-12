package cn.nobeta.backend.media.dto;

import java.util.List;

/**
 * Omitted tags or visibility keep their current values for rename-only clients.
 * Passing an empty tag list clears the tags.
 */
public record GalleryImageMetadataRequest(
    String displayName,
    List<String> tags,
    Boolean shown
) {
}
