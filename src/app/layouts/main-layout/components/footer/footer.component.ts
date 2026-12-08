
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/services/auth/auth.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.component.html',
})
export class FooterComponent implements OnInit {
  private readonly authService = inject(AuthService)
  userData = this.authService.userData;
  currentYear = new Date().getFullYear();
  ngOnInit(): void {
    this.authService.getUserData();

  }
}
