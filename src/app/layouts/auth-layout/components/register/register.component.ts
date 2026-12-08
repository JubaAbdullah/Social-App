import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/services/auth/auth.service';
import { dateOfBirthValidator, passwordMatchValidator } from '../../../../shared/validators/auth.validator';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private readonly authService = inject(AuthService)
  private readonly router = inject(Router)
  private readonly fb = inject(FormBuilder)
  isLoading = signal(false)
  showPassword = signal(false)
  showRePassword = signal(false)
  private readonly PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[#?!@$%^&*-]).{8,}$/;

  registerForm = this.fb.group(
    {
      name : ['' , [Validators.required, Validators.minLength(3)]],
      username: ['' ,[Validators.required, Validators.minLength(3)]],
      email : ['', [Validators.required , Validators.email]],
      dateOfBirth : ['',[Validators.required, dateOfBirthValidator()]],
      gender : ['', [Validators.required]],
      password : ['',[Validators.required, Validators.pattern(this.PASSWORD_PATTERN)]],
      rePassword: [, [Validators.required]],
    }, {
      validators: passwordMatchValidator()
    }
  ) 


  onSubmitRegister(){
    if(this.registerForm.valid){
      console.log(this.registerForm.value);
      // subscribe api 
      this.isLoading.set(true)
      this.authService.sendRegisterData(this.registerForm.value).subscribe({
        next:(res)=>{
          console.log(res);
          if(res.success){
              // navigate to login :-
            this.router.navigate(['/login'])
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
      this.registerForm.markAllAsTouched()
    }   
  }




  togglePassword(){
    this.showPassword.update((e)=> !e)
  }
  toggleRePassword(){
    this.showRePassword.update((e)=> !e)

  }
}


