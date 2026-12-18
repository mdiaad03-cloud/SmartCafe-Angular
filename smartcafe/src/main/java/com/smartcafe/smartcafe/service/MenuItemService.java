package com.smartcafe.smartcafe.service;
import com.smartcafe.smartcafe.model.MenuItem;
import org.springframework.data.domain.Page;
import java.util.*;
public interface MenuItemService {
    MenuItem addnewItem(MenuItem menuItem);
    List<MenuItem> getAllMenuitem();
    Page<MenuItem> getItemsAfterId(Integer lastId, int page, int size);
    List <MenuItem> getMenuItemsByCategoryid(Integer categoryid);
}
