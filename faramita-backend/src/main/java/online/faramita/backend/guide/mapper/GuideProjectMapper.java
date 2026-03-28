package online.faramita.backend.guide.mapper;

import online.faramita.backend.guide.model.GuideProject;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface GuideProjectMapper {

    List<GuideProject> findAdminList();

    GuideProject findById(@Param("id") Long id);

    long countBySlugExcludingId(@Param("slug") String slug, @Param("excludeId") Long excludeId);

    int insert(GuideProject guideProject);

    int update(GuideProject guideProject);

    List<GuideProject> findPublishedList();

    GuideProject findPublishedBySlug(@Param("slug") String slug);
}
