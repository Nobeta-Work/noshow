package online.faramita.backend.media.mapper;

import online.faramita.backend.media.model.GalleryImage;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface GalleryImageMapper {

    List<GalleryImage> findAll();

    GalleryImage findById(@Param("id") Long id);

    int insert(GalleryImage galleryImage);
}
