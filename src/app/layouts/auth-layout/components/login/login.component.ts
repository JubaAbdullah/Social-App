import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/auth/services/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink , ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly authService = inject(AuthService)
  private readonly fb = inject(FormBuilder)
  private readonly router = inject(Router)
  isLoading = signal(false);
  showPassword = signal(false);
  
  loginForm = this.fb.group({
    emailOrUsername: ['', Validators.required],
    password: ['', Validators.required]
  })

  togglePassword() {
    this.showPassword.update((e)=> !e);
  }


   onSubmitLogin(){
    if(this.loginForm.valid){

      const {emailOrUsername , password} = this.loginForm.getRawValue()
      let payload;
      if(emailOrUsername?.includes('@')){
        payload = {
          email: emailOrUsername,
          password: password
        }
      }else{
        payload = {
          username: emailOrUsername,
          password: password
        }
      }
      console.log(this.loginForm.value);
      // subscribe api 
      this.isLoading.set(true)
      this.authService.sendLoginData(payload).subscribe({
        next:(res)=>{
          if (res.success) {
            localStorage.setItem("socialToken" , res.data.token);
            localStorage.setItem("socialUser" , JSON.stringify(res.data.user));

            this.router.navigate(['/feed'])
          }
        },
        error:(err)=>{
          console.log(err);
          this.isLoading.set(false)
        },
        complete:()=>{
          this.isLoading.set(false)
        }
      })
    } else {
      this.loginForm.markAllAsTouched()
    }   
  }
}



