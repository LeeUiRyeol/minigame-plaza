"""farm/src 를 farm/index.html 하나로 합쳐요: python3 farm/src/build.py"""
import os
src = os.path.dirname(os.path.abspath(__file__))
read = lambda f: open(os.path.join(src, f), encoding='utf-8').read()
js = '\n'.join(read(f) for f in ['base.js', 'rules.js', 'i18n.js', 'net.js', 'art.js', 'game.js'])
out = read('shell.html').replace('/*JS*/', js).replace('/*MQTT*/', read('vendor/mqtt.min.js').replace('</script', '<\\/script'))
open(os.path.join(src, '..', 'index.html'), 'w', encoding='utf-8').write(out)
print(len(out))
