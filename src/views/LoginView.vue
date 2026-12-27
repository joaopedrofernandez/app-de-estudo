<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check, Eye, EyeOff, GraduationCap, LockKeyhole, Mail } from '@lucide/vue'
import { login } from '../services/authService.js'

const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  if (!email.value.trim() || !password.value) {
    error.value = 'Preencha seu e-mail e sua senha para continuar.'
    return
  }
  loading.value = true
  try {
    await login(email.value.trim(), password.value)
    router.replace(typeof route.query.next === 'string' ? route.query.next : '/')
  } catch (reason) {
    error.value = reason.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-aside">
      <div class="login-brand"><span class="brand-mark">
          <GraduationCap :size="23" />
        </span>Ritmo <b>ENEM</b></div>
      <div class="login-illustration" aria-hidden="true">
        <div class="cover-card">
          <div class="cover-card-head">
            <span class="eyebrow">PLANO DE HOJE</span>
            <span class="cover-card-count">1 de 3</span>
          </div>
          <ul class="cover-list">
            <li class="cover-item-done">
              <span class="cover-check"><Check :size="13" /></span>
              <span><b>Matemática</b><small>45 min de foco</small></span>
            </li>
            <li>
              <span class="cover-check"></span>
              <span><b>Redação</b><small>Escrever e revisar</small></span>
            </li>
            <li>
              <span class="cover-check"></span>
              <span><b>Questões</b><small>20 questões do dia</small></span>
            </li>
          </ul>
          <div class="cover-progress"><i></i></div>
        </div>
      </div>
      <div class="login-aside-copy"><span class="eyebrow">UM DIA DE CADA VEZ</span>
        <h2>Seu futuro começa no próximo <em>passo.</em></h2>
        <p>Um espaço só seu para aprender com propósito e acompanhar cada conquista.</p>
      </div>
      <div class="login-aside-footer"><span><span class="tiny-dot"></span> Sua jornada, no seu ritmo</span><span>01 —
          04</span></div>
    </section>
    <section class="login-main">
      <div class="login-form-wrap">
        <div class="login-mobile-cover">
          <div class="login-mobile-brand"><span class="brand-mark">
              <GraduationCap :size="22" />
            </span>Ritmo <b>ENEM</b></div>
          <div class="login-mobile-cover-row">
            <div><span class="eyebrow">UM DIA DE CADA VEZ</span>
              <p>Seu espaço de estudos, do seu jeito.</p>
            </div>
            <div class="login-cover-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          </div>
        </div>
        <div class="login-form-heading"><span class="form-kicker">QUE BOM TER VOCÊ DE VOLTA</span>
          <h1>Continue de onde <span>parou.</span></h1>
          <p>Acesse seu espaço pessoal de estudos.</p>
        </div>
        <form class="login-form" @submit.prevent="submit">
          <label for="email">E-mail</label>
          <div class="input-wrap">
            <Mail :size="18" /><input id="email" v-model="email" type="email" autocomplete="username"
              placeholder="voce@exemplo.com" required />
          </div>
          <div class="password-label"><label for="password">Senha</label><span class="private-badge">
              <LockKeyhole :size="12" /> Acesso privado
            </span></div>
          <div class="input-wrap">
            <LockKeyhole :size="18" /><input id="password" v-model="password" :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password" placeholder="Sua senha" required /><button class="reveal-button"
              type="button" :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
              @click="showPassword = !showPassword">
              <EyeOff v-if="showPassword" :size="18" />
              <Eye v-else :size="18" />
            </button>
          </div>
          <p v-if="error" class="form-error" role="alert">{{ error }}</p>
          <button class="button button-primary login-submit" type="submit" :disabled="loading">{{ loading ? 'Entrando…'
            : 'Entrar na minha conta' }}</button>
        </form>
        <p class="login-footnote">
          <LockKeyhole :size="14" /> Seus estudos são pessoais e ficam salvos neste dispositivo.
        </p>
      </div>
      <div class="login-copyright">Feito para sua jornada até o ENEM <span>·</span> Ritmo ENEM</div>
    </section>
  </main>
</template>
