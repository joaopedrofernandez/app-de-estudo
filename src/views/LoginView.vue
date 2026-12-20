<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, Sparkles } from '@lucide/vue'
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
        </span>ENEM <b>Study</b></div>
      <div class="login-illustration" aria-hidden="true">
        <div class="orbit orbit-one"></div>
        <div class="orbit orbit-two"></div>
        <div class="study-note note-top"><span></span><i></i><i></i><i></i></div>
        <div class="study-graph">
          <div class="graph-tick"></div>
          <div class="graph-tick"></div>
          <div class="graph-tick"></div>
          <div class="graph-line"></div><span class="graph-point point-a"></span><span
            class="graph-point point-b"></span><span class="graph-point point-c"></span>
        </div>
        <div class="book-shape">
          <BookOpenIcon />
        </div>
        <div class="study-note note-bottom"><span></span><i></i><i></i></div>
        <div class="spark spark-one">✦</div>
        <div class="spark spark-two">✧</div>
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
        <div class="login-form-heading"><span class="login-mobile-brand"><span class="brand-mark">
              <GraduationCap :size="22" />
            </span>ENEM <b>Study</b></span><span class="form-kicker">
            <Sparkles :size="14" /> QUE BOM TER VOCÊ DE VOLTA
          </span>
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
            : 'Entrar na minha conta' }}
            <ArrowRight v-if="!loading" :size="18" />
          </button>
        </form>
        <p class="login-footnote">
          <LockKeyhole :size="14" /> Seus estudos são pessoais e ficam salvos neste dispositivo.
        </p>
      </div>
      <div class="login-copyright">Feito para sua jornada até o ENEM <span>·</span> ENEM Study</div>
    </section>
  </main>
</template>

<script>
const BookOpenIcon = { template: '<svg viewBox="0 0 80 64" fill="none" aria-hidden="true"><path d="M40 15C29 6 15 9 7 14v37c12-6 23-3 33 5V15Z" fill="currentColor" opacity=".24"/><path d="M40 15c11-9 25-6 33-1v37c-12-6-23-3-33 5V15Z" fill="currentColor" opacity=".48"/><path d="M40 15v41M15 20l15 1m-15 8 15 1m20-9 15-1m-15 9 15-1" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>' }
export default { components: { BookOpenIcon } }
</script>
