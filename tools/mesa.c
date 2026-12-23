// The game's graphics calls on Mesa's software renderer, straight from Node: no window, no browser. Used by tools/mesa.mjs, which compiles it when needed.
#include <node_api.h>
#include <stdlib.h>
#include <string.h>
#include <dlfcn.h>
typedef long L; typedef L (*Fn)(L, L, L, L, L, L, L, L, L, L, L);
static void *gles, *egl; static Fn fns[256]; static int nfn = 0;
#define SYM(T, n) ((T)dlsym(gles, n))
static void bad(napi_env e, const char *m) { napi_throw_error(e, NULL, m); }
static napi_value num(napi_env e, double x) { napi_value v; napi_create_double(e, x, &v); return v; }
static napi_value str(napi_env e, const char *s) { napi_value v; napi_create_string_utf8(e, s, NAPI_AUTO_LENGTH, &v); return v; }

// a number, a boolean, nothing (0), a typed array or an ArrayBuffer (its address), a string (a copy, freed after the call)
static L arg(napi_env e, napi_value v, char **tmp) {
  napi_valuetype t; napi_typeof(e, v, &t); if (t == napi_number) { double d; napi_get_value_double(e, v, &d); return (L)d; }
  if (t == napi_boolean) { bool b; napi_get_value_bool(e, v, &b); return b; }
  if (t == napi_string) { size_t n; napi_get_value_string_utf8(e, v, NULL, 0, &n); char *s = malloc(n + 1); napi_get_value_string_utf8(e, v, s, n + 1, &n); *tmp = s; return (L)s; }
  if (t == napi_object) { bool is; napi_is_typedarray(e, v, &is); void *p = NULL; if (is) { napi_get_typedarray_info(e, v, NULL, NULL, &p, NULL, NULL); return (L)p; } napi_is_arraybuffer(e, v, &is); if (is) { napi_get_arraybuffer_info(e, v, &p, NULL); return (L)p; } }
  return 0;
}
#define ARGS(max) size_t n = max; napi_value a[max]; napi_get_cb_info(env, info, &n, a, NULL, NULL)
static napi_value find(napi_env env, napi_callback_info info) { ARGS(1); char *s = NULL; arg(env, a[0], &s); Fn f = (Fn)dlsym(gles, s); if (!f || nfn == 256) { bad(env, s); return NULL; } fns[nfn] = f; free(s); return num(env, nfn++); }
static napi_value call(napi_env env, napi_callback_info info) {
  ARGS(12); double id; napi_get_value_double(env, a[0], &id); L x[11] = {0}; char *tmp[11] = {0}; for (size_t i = 1; i < n; i++) x[i - 1] = arg(env, a[i], &tmp[i - 1]);
  L r = fns[(int)id](x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7], x[8], x[9], x[10]); for (int i = 0; i < 11; i++) if (tmp[i]) free(tmp[i]); return num(env, (double)(int)r);
}
// the few with real numbers in them
static napi_value real(napi_env env, napi_callback_info info) {
  ARGS(4); double x[4] = {0}; for (size_t i = 0; i < n; i++) napi_get_value_double(env, a[i], &x[i]);
  switch ((int)x[0]) { case 0: SYM(void (*)(float), "glClearDepthf")(x[1]); break; case 1: SYM(void (*)(float, float), "glPolygonOffset")(x[1], x[2]); break; case 2: SYM(void (*)(unsigned, unsigned, float), "glTexParameterf")((unsigned)x[1], (unsigned)x[2], (float)x[3]); break; } return NULL;
}
static napi_value source(napi_env env, napi_callback_info info) { ARGS(2); char *s = NULL, *t = NULL; L h = arg(env, a[0], &t); arg(env, a[1], &s); const char *q = s; SYM(void (*)(unsigned, int, const char **, const int *), "glShaderSource")((unsigned)h, 1, &q, NULL); free(s); return NULL; }
static napi_value gen(napi_env env, napi_callback_info info) { ARGS(1); char *s = NULL; arg(env, a[0], &s); unsigned h = 0; SYM(void (*)(int, unsigned *), s)(1, &h); free(s); return num(env, h); }
static napi_value del(napi_env env, napi_callback_info info) { ARGS(2); char *s = NULL, *t = NULL; arg(env, a[0], &s); unsigned h = (unsigned)arg(env, a[1], &t); SYM(void (*)(int, const unsigned *), s)(1, &h); free(s); return NULL; }
static napi_value geti(napi_env env, napi_callback_info info) { ARGS(3); char *s = NULL, *t = NULL; arg(env, a[0], &s); unsigned h = (unsigned)arg(env, a[1], &t), p = (unsigned)arg(env, a[2], &t); int v = 0; SYM(void (*)(unsigned, unsigned, int *), s)(h, p, &v); free(s); return num(env, v); }
static napi_value logOf(napi_env env, napi_callback_info info) { ARGS(2); char *s = NULL, *t = NULL; arg(env, a[0], &s); unsigned h = (unsigned)arg(env, a[1], &t); static char b[20000]; b[0] = 0; SYM(void (*)(unsigned, int, int *, char *), s)(h, sizeof b, NULL, b); free(s); return str(env, b); }
static napi_value active(napi_env env, napi_callback_info info) { ARGS(3); char *s = NULL, *t = NULL; arg(env, a[0], &s); unsigned h = (unsigned)arg(env, a[1], &t), i = (unsigned)arg(env, a[2], &t), ty = 0; int size = 0; char b[256] = {0}; SYM(void (*)(unsigned, unsigned, int, int *, int *, unsigned *, char *), s)(h, i, 256, NULL, &size, &ty, b); free(s);
  napi_value o; napi_create_object(env, &o); napi_set_named_property(env, o, "name", str(env, b)); napi_set_named_property(env, o, "type", num(env, ty)); napi_set_named_property(env, o, "size", num(env, size)); return o; }
static napi_value begin(napi_env env, napi_callback_info info) {
  setenv("LIBGL_ALWAYS_SOFTWARE", "1", 0); setenv("EGL_PLATFORM", "surfaceless", 0); egl = dlopen("libEGL.so.1", RTLD_NOW | RTLD_GLOBAL); gles = dlopen("libGLESv2.so.2", RTLD_NOW | RTLD_GLOBAL); if (!egl || !gles) { bad(env, "no libEGL or libGLESv2"); return NULL; }
  void *(*proc)(const char *) = dlsym(egl, "eglGetProcAddress"); void *(*gpd)(unsigned, void *, const void *) = proc("eglGetPlatformDisplayEXT"); void *d = gpd(0x31DD, NULL, NULL); int x, y;
  if (!((unsigned (*)(void *, int *, int *))dlsym(egl, "eglInitialize"))(d, &x, &y)) { bad(env, "eglInitialize failed"); return NULL; }
  ((unsigned (*)(unsigned))dlsym(egl, "eglBindAPI"))(0x30A0); int want[] = {0x3033, 0, 0x3040, 0x40, 0x3038}, k = 0, v3[] = {0x3098, 3, 0x3038}; void *cfg = NULL; ((unsigned (*)(void *, const int *, void **, int, int *))dlsym(egl, "eglChooseConfig"))(d, want, &cfg, 1, &k);
  void *c = ((void *(*)(void *, void *, void *, const int *))dlsym(egl, "eglCreateContext"))(d, k ? cfg : NULL, NULL, v3); if (!c || !((unsigned (*)(void *, void *, void *, void *))dlsym(egl, "eglMakeCurrent"))(d, NULL, NULL, c)) { bad(env, "no GL context"); return NULL; }
  return str(env, (const char *)SYM(const unsigned char *(*)(unsigned), "glGetString")(0x1F01));
}
NAPI_MODULE_INIT() {
  static const struct { const char *n; napi_callback f; } list[] = {{"begin", begin}, {"find", find}, {"call", call}, {"real", real}, {"source", source}, {"gen", gen}, {"del", del}, {"geti", geti}, {"log", logOf}, {"active", active}};
  for (size_t i = 0; i < sizeof list / sizeof *list; i++) { napi_value f; napi_create_function(env, list[i].n, NAPI_AUTO_LENGTH, list[i].f, NULL, &f); napi_set_named_property(env, exports, list[i].n, f); } return exports;
}
