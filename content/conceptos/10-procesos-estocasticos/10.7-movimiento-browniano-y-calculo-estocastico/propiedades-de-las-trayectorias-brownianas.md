---
id: propiedades-de-las-trayectorias-brownianas
titulo: Propiedades de las trayectorias brownianas
titulo_en: Sample path properties of Brownian motion
alias:
  - autosimilaridad browniana
  - trayectorias no derivables
  - ley del logaritmo iterado
modulo: 10
submodulo: '10.7'
orden: 3
nivel: avanzado
prerrequisitos:
  - movimiento-browniano
etiquetas:
  - movimiento browniano
  - autosimilaridad
  - fractales
  - regularidad de trayectorias
resumen: >
  Las trayectorias brownianas son continuas pero no derivables en ningún punto, autosimilares bajo el
  escalamiento de raíz cuadrada y cruzan cada nivel visitado infinitas veces en cualquier vecindad.
formula: '\Big(\tfrac{1}{\sqrt{c}}\,W_{ct}\Big)_{t \ge 0} \overset{d}{=} (W_t)_{t \ge 0}, \qquad \limsup_{h \to 0} \frac{|W_{t+h} - W_t|}{h} = \infty'
visualizacion:
  componente: BrownianLab
  parametros:
    modo: propiedades
    centro: 0
    acercamientos: 6
referencias:
  - clave: durrett
  - clave: karlin-taylor
publicado: true
---

## Intuición

Al acercarse a una curva suave, como la gráfica de una parábola, cada vez se parece más a una recta: esa recta es su tangente, y su pendiente es la derivada. Con una trayectoria browniana pasa algo distinto. Al ampliar una ventana cuatro veces en el tiempo, la trayectoria no se endereza: aparece la misma irregularidad, con picos y valles nuevos. Si además se amplía el eje vertical por la raíz de cuatro, es decir por dos, la imagen es estadísticamente idéntica a la original.

Esa autosimilaridad tiene consecuencias. Como en un intervalo de duración $h$ el cambio típico es del orden de $\sqrt{h}$, el cociente cambio entre tiempo es del orden de $1/\sqrt{h}$, que crece sin límite cuando $h$ se achica: no hay pendiente en ningún punto. Y si la trayectoria pasa por cero, al acercarse a ese punto se ve que lo cruza muchas veces, y al acercarse más, otras tantas: los ceros cerca de un cero se acumulan sin fin.

Estas propiedades no son defectos de una simulación burda, sino rasgos exactos del límite, y obligan a reconstruir el cálculo para integrar respecto al movimiento browniano.

## Definición

:::teorema[Propiedades de las trayectorias]
Casi seguramente, las trayectorias del movimiento browniano estándar $W$ cumplen:

1. **Continuidad de Hölder.** Para todo $\gamma < 1/2$ son localmente $\gamma$-Hölder: $|W_t - W_s| \le K |t - s|^{\gamma}$ en intervalos acotados.
2. **No derivabilidad.** No son derivables en ningún $t$: $\limsup_{h \to 0} |W_{t+h} - W_t|/|h| = \infty$.
3. **Autosimilaridad.** Para $c > 0$, $\big(c^{-1/2} W_{ct}\big)_{t \ge 0}$ es otro movimiento browniano.
4. **Ceros.** El conjunto $\{t : W_t = 0\}$ es cerrado, no acotado, sin puntos aislados y de medida de Lebesgue cero; en todo intervalo $(0, \varepsilon)$ hay infinitos ceros.
5. **Ley del logaritmo iterado.** $\limsup_{t \to \infty} W_t/\sqrt{2 t \log \log t} = 1$.
:::

:::nota[Qué significa cada símbolo]
- $W_t$: movimiento browniano estándar en el tiempo $t$.
- $\gamma$: exponente de Hölder; $K$: constante que depende de la trayectoria y del intervalo.
- $h$: incremento de tiempo; $|W_{t+h} - W_t|/|h|$: cociente de diferencias.
- $\limsup$: límite superior.
- $c$: factor de cambio de escala en el tiempo.
- $\varepsilon$: longitud de un intervalo pequeño junto a 0.
- $\log \log t$: logaritmo natural aplicado dos veces.
:::

## Cómo usar la visualización

Se genera una trayectoria en $[0, 1]$ y se hacen acercamientos sucesivos: cada uno toma una cuarta parte de la ventana anterior, alrededor del centro elegido, y rellena el detalle con la construcción del punto medio de Lévy, que es exacta. El panel izquierdo muestra la ventana en sus unidades, con la ventana del siguiente acercamiento entre líneas discontinuas. El derecho muestra la misma ventana reescalada por $\sqrt{w}$: se ve igual en todos los acercamientos. El panel de valores da el ancho, el rango con y sin reescalar, el mayor cociente $|\Delta W|/\Delta t$ y los cambios de signo.

Se controlan el centro del acercamiento y el número de acercamientos.

Experimentos sugeridos:

- Con el centro en 0, observa que la trayectoria sigue cruzando el cero en cada acercamiento.
- Verifica que el rango sin reescalar se reduce a la mitad en cada acercamiento y el reescalado se mantiene del mismo orden.
- Observa que el mayor cociente $|\Delta W|/\Delta t$ se duplica en cada acercamiento.

## Ejemplo

Se estima el tamaño de los cambios de una trayectoria browniana en ventanas cada vez más cortas.

1. En una ventana de duración $h = 1$, $\mathbb{E}|W_{t+h} - W_t| = \sqrt{2h/\pi} = 0.798$.
2. Con $h = 1/16$: $\sqrt{2/(16\pi)} = 0.199$, la cuarta parte, porque $\sqrt{1/16} = 1/4$.
3. Cociente medio $\mathbb{E}|\Delta W|/h$: con $h = 1$ vale 0.798; con $h = 1/16$ vale $0.199 \cdot 16 = 3.19$.
4. Con $h = 1/4096$ (seis acercamientos de 4): cambio medio $0.0125$ y cociente $51$.
5. El cociente crece como $1/\sqrt{h}$ sin límite: no hay derivada.

:::figura[El ejemplo de los cocientes: acercándose alrededor de t = 0.5, el rango sin reescalar se reduce a la mitad en cada acercamiento y el mayor cociente |ΔW|/Δt se duplica.]{componente="BrownianLab"}
```yaml
modo: propiedades
centro: 0.5
acercamientos: 6
```
:::

## Propiedades

- **Variación total infinita.** En cualquier intervalo, la suma de $|\Delta W|$ sobre particiones finas crece sin límite, mientras que la suma de cuadrados tiende a la duración del intervalo.
- **Dimensión fractal.** La gráfica de una trayectoria tiene dimensión de Hausdorff $3/2$.
- **Máximos locales densos.** Los máximos locales forman un conjunto denso en el tiempo.
- **Inversión del tiempo.** $t\,W_{1/t}$, definido como 0 en $t = 0$, es otro movimiento browniano; con él, el comportamiento cerca de 0 se traduce al comportamiento cerca de infinito.

:::figura[Propiedad de autosimilaridad: con siete acercamientos, la ventana mide 4 elevado a -7 del intervalo original y, reescalada, se ve igual que la trayectoria completa.]{componente="BrownianLab"}
```yaml
modo: propiedades
centro: 0.3
acercamientos: 7
```
:::

## Errores comunes

- **Atribuir la irregularidad a la resolución de la simulación.** Una simulación con más puntos no suaviza la trayectoria: la irregularidad es del objeto límite.
- **Reescalar el eje vertical por el mismo factor que el tiempo.** El factor correcto es la raíz: al dividir el tiempo entre 4, los cambios se dividen entre 2. Con un factor lineal, la ventana se aplanaría al acercarse.
- **Aplicar la regla de la cadena ordinaria.** Sin derivada, $d(W_t^2) \ne 2 W_t\, dW_t$; el término adicional $dt$ del lema de Itô proviene de la variación cuadrática.

:::figura[Error común: atribuir la irregularidad a la simulación. Cerca de t = 0, cada acercamiento revela nuevos cruces del cero en lugar de una curva suave.]{componente="BrownianLab"}
```yaml
modo: propiedades
centro: 0
acercamientos: 5
```
:::

## Conexiones

Describe la regularidad del [[movimiento-browniano]], una función [[continuidad|continua]] que no tiene [[derivada-como-pendiente-y-razon-de-cambio|derivada]] en ningún punto. La autosimilaridad se ve también en el [[movimiento-browniano-como-limite-de-caminatas-aleatorias|límite de caminatas]], y la variación total infinita frente a la [[variacion-cuadratica]] finita explica por qué la [[integral-de-ito]] y el [[lema-de-ito]] necesitan un cálculo nuevo. Los ceros se estudian con el [[tiempo-de-primer-paso-del-movimiento-browniano]].

## Formulario

:::formula[Autosimilaridad]
$$
\Big(\tfrac{1}{\sqrt{c}}\,W_{ct}\Big)_{t \ge 0} \overset{d}{=} (W_t)_{t \ge 0}
$$

- $c > 0$: factor de escala del tiempo.
- $\overset{d}{=}$: igualdad en distribución de procesos.
:::

:::formula[Tamaño medio de un incremento]
$$
\mathbb{E}|W_{t+h} - W_t| = \sqrt{\frac{2h}{\pi}}
$$

- $h > 0$: duración del intervalo.
- $W_{t+h} - W_t$: incremento, con ley $\mathcal{N}(0, h)$.
:::

:::formula[No derivabilidad]
$$
\limsup_{h \to 0} \frac{|W_{t+h} - W_t|}{|h|} = \infty
$$

- $h$: incremento de tiempo que tiende a cero.
- El cociente de diferencias no tiene límite finito en ningún $t$.
:::

:::formula[Ley del logaritmo iterado]
$$
\limsup_{t \to \infty} \frac{W_t}{\sqrt{2 t \log \log t}} = 1
$$

- $W_t$: movimiento browniano en tiempos grandes.
- $\sqrt{2 t \log \log t}$: envolvente que la trayectoria toca infinitas veces y casi nunca rebasa por mucho.
:::
