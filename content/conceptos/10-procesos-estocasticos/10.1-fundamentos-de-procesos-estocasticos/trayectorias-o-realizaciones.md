---
id: trayectorias-o-realizaciones
titulo: Trayectorias o realizaciones
titulo_en: Sample paths or realizations
alias:
  - trayectoria muestral
  - realización de un proceso
  - función muestral
modulo: 10
submodulo: '10.1'
orden: 3
nivel: intermedio
prerrequisitos:
  - espacio-de-estados-y-conjunto-indice
etiquetas:
  - trayectorias
  - realizaciones
  - simulación
  - espacio de trayectorias
resumen: >
  Al fijar un resultado ω, el proceso se convierte en una función determinista del tiempo,
  la que asigna a cada t el valor Xₜ(ω). Cada trayectoria es una de las historias posibles; el proceso es la ley sobre todas ellas.
formula: 't \mapsto X_t(\omega), \qquad \omega \in \Omega \text{ fijo}'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: realizacion
    pasos: 20
    realizaciones: 40
    p: 0.5
referencias:
  - clave: karlin-taylor
  - clave: durrett
publicado: true
---

## Intuición

Un pronóstico del tiempo para la próxima semana no es una sola curva: los meteorólogos corren el mismo modelo muchas veces con pequeñas variaciones y obtienen un abanico de historias posibles de la temperatura. Cada historia completa, de lunes a domingo, es una trayectoria. La semana que efectivamente ocurra será una de ellas, y cuando termine no habrá incertidumbre: quedará una función concreta del tiempo.

Una trayectoria es, por tanto, lo que se obtiene cuando el azar ya decidió todo. En la definición formal, el azar completo se resume en un solo resultado $\omega$ del espacio muestral, y ese $\omega$ fija el valor del proceso en todos los instantes al mismo tiempo, no instante por instante.

Esta idea cambia la forma de pensar las probabilidades: un proceso estocástico es una forma de elegir al azar una función entera. Preguntas como "la temperatura bajó de cero en algún momento" son preguntas sobre la trayectoria elegida, y su probabilidad es la proporción de trayectorias, pesadas por su probabilidad, que cumplen la condición.

## Definición

:::definicion[Trayectoria]
Sea $\{X_t\}_{t \in T}$ un proceso con valores en $S$ definido sobre $(\Omega, \mathcal{F}, P)$. Para cada $\omega \in \Omega$, la función
$$
X_\cdot(\omega) : T \to S, \qquad t \mapsto X_t(\omega)
$$
se llama trayectoria, realización o función muestral del proceso correspondiente a $\omega$.
:::

El proceso induce así una función aleatoria $\omega \mapsto X_\cdot(\omega)$ con valores en el espacio de funciones $S^T$. Un evento sobre trayectorias, como $\{\omega : X_t(\omega) > 0 \text{ para todo } t \le 10\}$, tiene probabilidad cuando se puede escribir con los eventos de $\mathcal{F}$; para $T$ numerable esto siempre ocurre.

:::nota[Qué significa cada símbolo]
- $\omega$: resultado del azar, fijo en esta definición.
- $\Omega$: espacio muestral.
- $X_t(\omega)$: valor del proceso en $t$ para ese resultado.
- $X_\cdot(\omega)$: la trayectoria completa; el punto indica que el tiempo es el argumento libre.
- $T$: conjunto índice.
- $S$: espacio de estados.
- $S^T$: conjunto de todas las funciones de $T$ en $S$.
- $\mathcal{F}$, $P$: eventos y medida de probabilidad.
:::

## Cómo usar la visualización

Cada resultado $\omega$ es una sucesión de volados con probabilidad de sol $p$. Los volados del resultado actual aparecen uno por uno y la trayectoria $n \mapsto S_n(\omega)$ se dibuja a la par: un sol sube un escalón y un águila lo baja. Al terminar un resultado, su trayectoria queda en gris y empieza el siguiente. El panel cuenta cuántas trayectorias distintas han aparecido.

Los controles fijan el número de volados $n$ por resultado, el número de resultados y $p$.

Experimentos sugeridos:

- Con $n = 4$ y 64 resultados, observa que nunca aparecen más de $2^4 = 16$ trayectorias distintas: cada trayectoria corresponde a una sucesión de volados.
- Sube $p$ a 0.8 y observa que el abanico entero se inclina hacia arriba: cambia la probabilidad de cada trayectoria, no la regla que la construye.

## Ejemplo

Un equipo de futbol juega 5 partidos; en cada uno gana con probabilidad 0.6 o pierde con probabilidad 0.4, independientemente. Sea $X_n$ el número de victorias menos derrotas después de $n$ partidos.

1. El resultado $\omega = GGPGP$ (G gana, P pierde) fija la trayectoria $X_0 = 0$, $X_1 = 1$, $X_2 = 2$, $X_3 = 1$, $X_4 = 2$, $X_5 = 1$.
2. Su probabilidad es $0.6^3 \cdot 0.4^2 = 0.03456$.
3. Hay $2^5 = 32$ trayectorias posibles. La más probable es $GGGGG$, con $0.6^5 = 0.0778$.
4. El evento "el saldo nunca es negativo" es una propiedad de la trayectoria completa. Se cumple en 10 de las 32 trayectorias, y sumando sus probabilidades se obtiene $P = 0.6^5 + 4 \cdot 0.6^4 \cdot 0.4 + 5 \cdot 0.6^3 \cdot 0.4^2 = 0.0778 + 0.2074 + 0.1728 = 0.458$.

:::figura[El ejemplo del equipo: trayectorias de 5 partidos con probabilidad de ganar 0.6; cada resultado ω produce una de las 32 trayectorias posibles.]{componente="ProcessFoundations"}
```yaml
modo: realizacion
pasos: 5
realizaciones: 60
p: 0.6
```
:::

## Propiedades

- **Una trayectoria por resultado.** La correspondencia $\omega \mapsto X_\cdot(\omega)$ asigna a cada resultado una función completa; distintos resultados pueden dar la misma trayectoria.
- **Proceso como función aleatoria.** La ley del proceso es una distribución de probabilidad sobre el espacio de trayectorias.
- **Regularidad.** Según el proceso, las trayectorias son escaleras (Poisson), funciones continuas pero muy irregulares (browniano) o sucesiones de puntos (tiempo discreto). La regularidad es una propiedad casi segura de las trayectorias, no de las distribuciones de cada $X_t$.
- **Simulación.** Simular un proceso es generar trayectorias; las probabilidades de eventos sobre trayectorias se estiman con la proporción de trayectorias simuladas que los cumplen.

:::figura[Propiedad: con 5 volados por resultado, 64 resultados producen a lo sumo 32 trayectorias distintas.]{componente="ProcessFoundations"}
```yaml
modo: realizacion
pasos: 5
realizaciones: 64
p: 0.5
```
:::

:::figura[Propiedad de regularidad: trayectorias continuas pero irregulares del movimiento browniano; cada nueva trayectoria es una función entera del tiempo.]{componente="ProcessFoundations"}
```yaml
modo: familia
proceso: browniano
corte: 0.8
realizaciones: 60
```
:::

## Errores comunes

- **Pensar que el azar se decide instante por instante de forma separada.** En la definición, un solo $\omega$ fija toda la trayectoria; la revelación paso a paso es solo la forma en que se observa.
- **Tomar una trayectoria típica como representativa de todas.** Una sola realización puede ser poco usual; las conclusiones sobre el proceso requieren muchas realizaciones o un argumento probabilístico.
- **Confundir la media de las trayectorias con una trayectoria.** La curva $t \mapsto \mathbb{E}[X_t]$ suele ser suave aunque ninguna trayectoria lo sea.

:::figura[Error común: con una moneda cargada (p = 0.3) una sola trayectoria puede subir por un rato; el abanico completo muestra la tendencia a bajar.]{componente="ProcessFoundations"}
```yaml
modo: realizacion
pasos: 30
realizaciones: 80
p: 0.3
```
:::

## Conexiones

Es la segunda lectura de un [[proceso-estocastico]]: fijar el resultado en lugar del tiempo. Los conjuntos que intervienen se describen en [[espacio-de-estados-y-conjunto-indice]]. La [[estimacion-de-probabilidades-por-simulacion-monte-carlo]] estima probabilidades de eventos sobre trayectorias contando realizaciones, y la [[ley-fuerte-de-los-grandes-numeros]] es un enunciado sobre casi todas las trayectorias de los promedios.

## Formulario

:::formula[Trayectoria]
$$
X_\cdot(\omega) : T \to S, \qquad t \mapsto X_t(\omega)
$$

- $\omega$: resultado fijo del azar.
- $X_\cdot(\omega)$: trayectoria completa correspondiente a $\omega$.
- $T$: conjunto índice.
- $S$: espacio de estados.
- $t$: instante.
- $X_t(\omega)$: valor de la trayectoria en $t$.
:::

:::formula[Probabilidad de una trayectoria de volados]
$$
P(\omega) = p^{k}(1 - p)^{n - k}
$$

- $P(\omega)$: probabilidad del resultado $\omega$, una sucesión de volados.
- $n$: número de volados.
- $k$: número de soles en $\omega$.
- $p$: probabilidad de sol en cada volado.
- $1 - p$: probabilidad de águila.
:::

:::formula[Número de trayectorias de n volados]
$$
|\{X_\cdot(\omega)\}| = 2^n
$$

- $|\cdot|$: número de elementos del conjunto.
- $X_\cdot(\omega)$: trayectoria de cada resultado.
- $n$: número de volados.
- $2^n$: sucesiones distintas de $n$ volados, cada una con su trayectoria.
:::

:::formula[Probabilidad de un evento de trayectorias]
$$
P(A) = \sum_{\omega \,:\, X_\cdot(\omega) \in A} P(\omega)
$$

- $A$: conjunto de trayectorias, como "nunca negativa".
- $\omega$: resultados cuya trayectoria pertenece a $A$.
- $X_\cdot(\omega)$: trayectoria del resultado $\omega$.
- $P(\omega)$: probabilidad de cada resultado, en un espacio muestral finito.
:::
