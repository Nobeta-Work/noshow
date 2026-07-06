package online.faramita.backend.auth.mapper;

import online.faramita.backend.auth.model.AdminUser;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface AdminUserMapper {

    long countAll();

    AdminUser findByUsername(@Param("username") String username);

    int insert(AdminUser adminUser);
}
