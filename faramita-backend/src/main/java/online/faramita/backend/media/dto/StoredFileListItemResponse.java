package online.faramita.backend.media.dto;

import java.time.LocalDateTime;

public record StoredFileListItemResponse(
    Long id,
    String originalFilename,
    String extension,
    String contentType,
    Long fileSize,
    String downloadUrl,
    Long uploadedBy,
    LocalDateTime uploadedAt
) {
}
