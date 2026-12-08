import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { FeedComponent } from './features/feed/feed.component';
import { ProfileComponent } from './features/profile/profile.component';
import { NotificationsComponent } from './features/notifications/notifications.component';
import { NotFoundComponent } from './features/not-found/not-found.component';
import { ChangePassComponent } from './features/change-pass/change-pass.component';
import { isAllowedAuthGuard } from './core/auth/guards/is-allowed-auth-guard';
import { alreadyLoggedGuard } from './core/auth/guards/already-logged-guard';
import { LoginComponent } from './layouts/auth-layout/components/login/login.component';
import { RegisterComponent } from './layouts/auth-layout/components/register/register.component';
import { PostDetailsComponent } from './features/post-details/post-details.component';
import { SuggestionsComponent } from './features/feed/components/right-side-feed/components/suggestions/suggestions.component';
import { MyPostsComponent } from './features/my-posts/my-posts/my-posts.component';
import { SavePostsComponent } from './features/save-posts/save-posts/save-posts.component';
import { SettingsComponent } from './features/settings/settings/settings.component';

export const routes: Routes = [
    {path : '' , redirectTo : 'login' , pathMatch: 'full'},
    {path : '' ,  canActivate : [alreadyLoggedGuard], component : AuthLayoutComponent , children : [
        {path : 'login' , component : LoginComponent },
        {path : 'register' , component : RegisterComponent},
        {path: 'changePassword' , component : ChangePassComponent}
    ]},
    {path : '' , canActivate:[isAllowedAuthGuard] ,component : MainLayoutComponent , children : [
        {path: 'feed' , component : FeedComponent},
        {path: 'settings' , component : SettingsComponent},
        {path: 'my-posts' , component : MyPostsComponent},
        {path: 'saved' , component : SavePostsComponent},
        {path: 'suggestions' , component : SuggestionsComponent},
        {path: 'post-details/:id' , component : PostDetailsComponent},
        {path: 'profile/:id' , component : ProfileComponent},
        {path: 'notifications' , component : NotificationsComponent},
    ]},
    {path : '**' , component : NotFoundComponent}
];
