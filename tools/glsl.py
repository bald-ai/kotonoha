# Compiles and links GLSL ES 3.00 pairs with Mesa (software), no window, no browser. stdin: JSON [{name, vert, frag}]
import ctypes as C, json, sys, os
os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE', '1'); os.environ.setdefault('EGL_PLATFORM', 'surfaceless')
E, G = C.CDLL('libEGL.so.1'), C.CDLL('libGLESv2.so.2')
E.eglGetProcAddress.restype = C.c_void_p; E.eglGetDisplay.restype = C.c_void_p; E.eglCreateContext.restype = C.c_void_p
E.eglCreateContext.argtypes = [C.c_void_p, C.c_void_p, C.c_void_p, C.POINTER(C.c_int)]; E.eglMakeCurrent.argtypes = [C.c_void_p] * 4; E.eglInitialize.argtypes = [C.c_void_p, C.POINTER(C.c_int), C.POINTER(C.c_int)]
gpd = C.CFUNCTYPE(C.c_void_p, C.c_uint, C.c_void_p, C.c_void_p)(E.eglGetProcAddress(b'eglGetPlatformDisplayEXT'))
d = gpd(0x31DD, None, None); a, b = C.c_int(), C.c_int()
if not E.eglInitialize(d, a, b): sys.exit('no EGL: %x' % E.eglGetError())
E.eglBindAPI(0x30A0); E.eglChooseConfig.argtypes = [C.c_void_p, C.POINTER(C.c_int), C.POINTER(C.c_void_p), C.c_int, C.POINTER(C.c_int)]
cfg, n = C.c_void_p(), C.c_int(); E.eglChooseConfig(d, (C.c_int * 5)(0x3033, 0, 0x3040, 0x40, 0x3038), C.byref(cfg), 1, n)
ctx = E.eglCreateContext(d, cfg if n.value else None, None, (C.c_int * 3)(0x3098, 3, 0x3038))
if not ctx or not E.eglMakeCurrent(d, None, None, ctx): sys.exit('no context: %x' % E.eglGetError())
G.glGetString.restype = C.c_char_p; print(G.glGetString(0x1F02).decode(), file=sys.stderr)
def shader(kind, src):
    s = G.glCreateShader(kind); p = C.c_char_p(src.encode()); G.glShaderSource(s, 1, C.byref(p), None); G.glCompileShader(s); ok = C.c_int(); G.glGetShaderiv(s, 0x8B81, C.byref(ok)); log = C.create_string_buffer(8000); G.glGetShaderInfoLog(s, 8000, None, log); return s, ok.value, log.value.decode(errors='replace')
bad = 0
for j in json.load(sys.stdin):
    v, ov, lv = shader(0x8B31, j['vert']); f, of, lf = shader(0x8B30, j['frag']); msg = []
    if not ov: msg.append('VERT ' + lv)
    if not of: msg.append('FRAG ' + lf)
    if ov and of:
        p = G.glCreateProgram(); G.glAttachShader(p, v); G.glAttachShader(p, f); G.glLinkProgram(p); ok = C.c_int(); G.glGetProgramiv(p, 0x8B82, C.byref(ok)); log = C.create_string_buffer(8000); G.glGetProgramInfoLog(p, 8000, None, log)
        if not ok.value: msg.append('LINK ' + log.value.decode(errors='replace'))
        u = C.c_int(); G.glGetProgramiv(p, 0x8B86, C.byref(u)); j['uniforms'] = u.value
    print(('ok   ' if not msg else 'FAIL ') + j['name'] + (f"  ({j.get('uniforms')} uniforms)" if not msg else '\n' + '\n'.join(msg)[:1800])); bad += bool(msg)
sys.exit(1 if bad else 0)
