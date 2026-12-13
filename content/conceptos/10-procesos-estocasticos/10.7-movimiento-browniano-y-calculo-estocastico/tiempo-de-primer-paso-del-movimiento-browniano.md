---
id: tiempo-de-primer-paso-del-movimiento-browniano
titulo: Tiempo de primer paso del movimiento browniano
titulo_en: First passage time of Brownian motion
alias:
  - tiempo de llegada a un nivel
  - distribución de Lévy
  - gaussiana inversa
  - principio de reflexión browniano
modulo: 10
submodulo: '10.7'
orden: 8
nivel: avanzado
prerrequisitos:
  - movimiento-browniano-con-deriva
  - principio-de-reflexion
etiquetas:
  - movimiento browniano
  - tiempos de paro
  - principio de reflexión
  - gaussiana inversa
resumen: >
  Primer instante en que un movimiento browniano alcanza un nivel a. Sin deriva llega con probabilidad uno
  pero con media infinita; con deriva positiva su tiempo sigue una distribución gaussiana inversa.
formula: 'P(\tau_a \le t) = 2\,P(W_t \ge a) = 2\Big(1 - \Phi\big(\tfrac{a}{\sqrt{t}}\big)\Big), \qquad \tau_a = \inf\{t \ge 0 : W_t = a\}'
visualizacion:
  componente: BrownianLab
  parametros:
    modo: primer-paso
    nivel: 1
    deriva: 0
    sigma: 1
    horizonte: 5
    trayectorias: 1000
referencias:
  - clave: karlin-taylor
  - clave: durrett
  - clave: ross-procesos
publicado: true
---

## Intuición

Un inversionista compra una acción y decide vender en cuanto su ganancia acumulada, modelada como un movimiento browniano, llegue a un nivel fijo. ¿Cuánto tendrá que esperar? La respuesta depende mucho de la deriva. Si el precio tiende a subir, la espera es finita en promedio. Si no tiene tendencia, el precio llega al nivel con probabilidad uno, pero el tiempo de espera tiene media infinita: algunas trayectorias se alejan hacia abajo y tardan muchísimo en regresar.

Para el caso sin deriva hay un argumento elegante, el principio de reflexión. Cada trayectoria que toca el nivel $a$ antes de $t$ y termina abajo tiene una trayectoria gemela, reflejada en $a$ desde el primer contacto, que termina arriba con la misma probabilidad. Por eso la probabilidad de haber tocado $a$ antes de $t$ es el doble de la probabilidad de estar arriba de $a$ en $t$.

Con deriva negativa la historia cambia: hay una probabilidad positiva de no llegar nunca. Esa probabilidad, y la distribución completa del tiempo de llegada, se obtienen con martingalas exponenciales.

## Definición

:::definicion[Tiempo de primer paso]
Para $X_t = \mu t + \sigma W_t$ y un nivel $a > 0$, el tiempo de primer paso es
$$
\tau_a = \inf\{t \ge 0 : X_t = a\},
$$
con $\tau_a = \infty$ si el nivel nunca se alcanza. Es un tiempo de paro.
:::

:::teorema[Ley del tiempo de primer paso]
Su densidad es
$$
f_{\tau_a}(t) = \frac{a}{\sigma\sqrt{2\pi t^3}} \exp\!\Big(-\frac{(a - \mu t)^2}{2\sigma^2 t}\Big), \qquad t > 0.
$$
Con $\mu = 0$, el principio de reflexión da $P(\tau_a \le t) = 2\big(1 - \Phi(a/(\sigma\sqrt{t}))\big)$ y $\mathbb{E}[\tau_a] = \infty$. Con $\mu > 0$, $\tau_a$ es gaussiana inversa con media $a/\mu$ y varianza $a\sigma^2/\mu^3$. Con $\mu < 0$, $P(\tau_a < \infty) = e^{2\mu a/\sigma^2}$.
:::

:::nota[Qué significa cada símbolo]
- $\tau_a$: primer tiempo en que el proceso alcanza el nivel $a$.
- $X_t$: movimiento browniano con deriva $\mu$ y volatilidad $\sigma$.
- $a > 0$: nivel objetivo.
- $\inf$: ínfimo, el primer instante del conjunto.
- $f_{\tau_a}(t)$: densidad del tiempo de llegada.
- $\Phi$: función de distribución de la normal estándar.
- $W_t$: movimiento browniano estándar.
:::

## Cómo usar la visualización

Muchas trayectorias corren a la vez y cada una se detiene al tocar el nivel $a$, marcado con un punto. A la derecha, una trayectoria libre y su reflejo en $a$ desde el primer contacto ilustran el principio de reflexión. Abajo, el histograma de los tiempos de llegada hasta el instante actual se compara con la densidad exacta, y la fracción de trayectorias que ya llegaron se compara con $P(\tau_a \le t)$. El panel da además la probabilidad de llegar alguna vez y la media.

Se controlan el nivel, la deriva, la volatilidad y el número de trayectorias.

Experimentos sugeridos:

- Sin deriva y con $a = 1$, verifica que en $t = 1$ ya llegó cerca del 32 % de las trayectorias.
- Pon una deriva de 1 y nivel 2 y observa que el histograma se concentra alrededor de $a/\mu = 2$.
- Pon una deriva de $-0.5$ y observa que la fracción que llega se estanca cerca de $e^{-1} = 0.37$.

## Ejemplo

La ganancia acumulada de una inversión es un movimiento browniano estándar, en miles de pesos, y se vende al ganar $a = 1$.

1. Probabilidad de vender en el primer año: $2(1 - \Phi(1)) = 0.317$.
2. En los primeros 4 años: $2(1 - \Phi(0.5)) = 0.617$; en 5 años, $2(1 - \Phi(0.447)) = 0.655$.
3. Mediana del tiempo de espera: $2(1 - \Phi(1/\sqrt{t})) = 0.5$ da $1/\sqrt{t} = 0.674$, es decir, $t = 2.2$ años.
4. Media: infinita, porque la densidad decae como $t^{-3/2}$.
5. Si la ganancia tiene deriva $\mu = 0.5$ por año, el tiempo medio de venta baja a $a/\mu = 2$ años, con varianza $1/0.125 = 8$.

:::figura[El ejemplo de la venta al ganar 1 sin deriva: en 5 años llega cerca del 65 % de las trayectorias y el histograma tiene una cola larga a la derecha.]{componente="BrownianLab"}
```yaml
modo: primer-paso
nivel: 1
deriva: 0
sigma: 1
horizonte: 5
trayectorias: 2000
```
:::

## Propiedades

- **Principio de reflexión.** Sin deriva, $P(\max_{s \le t} W_s \ge a) = P(\tau_a \le t) = 2 P(W_t \ge a)$.
- **Escalamiento.** Sin deriva, $\tau_a$ tiene la misma ley que $a^2 \tau_1$: duplicar el nivel cuadruplica los tiempos.
- **Media finita con deriva favorable.** Con $\mu > 0$, $\mathbb{E}[\tau_a] = a/\mu$ por el paro opcional aplicado a $X_t - \mu t$.
- **Proceso de primeros pasos.** Como función de $a$, $(\tau_a)_{a \ge 0}$ tiene incrementos independientes: es un proceso de Lévy estable de índice 1/2.

:::figura[Propiedad de media finita: con deriva 1 y nivel 2, los tiempos de llegada se concentran alrededor de a/μ = 2 y en 5 unidades de tiempo llega cerca del 96 %.]{componente="BrownianLab"}
```yaml
modo: primer-paso
nivel: 2
deriva: 1
sigma: 1
horizonte: 5
trayectorias: 1000
```
:::

## Errores comunes

- **Confundir "llega con probabilidad uno" con "llega pronto".** Sin deriva el nivel se alcanza casi seguramente, pero el tiempo esperado es infinito.
- **Comprobar el nivel solo en los puntos de la rejilla.** Una trayectoria simulada puede cruzar el nivel entre dos puntos sin que se note; sin corrección, los tiempos simulados salen sistemáticamente tarde. La simulación usa la probabilidad de cruce de un puente browniano para evitarlo.
- **Olvidar la deriva negativa.** Con $\mu = -0.5$ y $a = 1$, la probabilidad de llegar alguna vez es $e^{-1} = 0.37$, no uno.

:::figura[Error común: con deriva -0.5, la fracción que llega a 1 se estanca y en 5 unidades de tiempo apenas pasa de 0.33, rumbo a e^-1 = 0.37.]{componente="BrownianLab"}
```yaml
modo: primer-paso
nivel: 1
deriva: -0.5
sigma: 1
horizonte: 5
trayectorias: 1000
```
:::

## Conexiones

Es un caso de los [[tiempos-de-paro]] para el [[movimiento-browniano-con-deriva]] y la versión continua del [[tiempo-de-primera-llegada]] de las caminatas, con el [[principio-de-reflexion]] como herramienta. Su media se obtiene con el [[teorema-de-paro-opcional]] y el cruce entre puntos de la rejilla se corrige con el [[puente-browniano]].

## Formulario

:::formula[Densidad del tiempo de primer paso]
$$
f_{\tau_a}(t) = \frac{a}{\sigma\sqrt{2\pi t^3}} \exp\!\Big(-\frac{(a - \mu t)^2}{2\sigma^2 t}\Big)
$$

- $a > 0$: nivel; $\mu$: deriva; $\sigma$: volatilidad.
- $t > 0$: tiempo de llegada.
:::

:::formula[Principio de reflexión]
$$
P(\tau_a \le t) = 2\Big(1 - \Phi\Big(\frac{a}{\sigma\sqrt{t}}\Big)\Big), \qquad \mu = 0
$$

- $\Phi$: distribución normal estándar.
- $a$, $\sigma$, $t$: nivel, volatilidad y tiempo.
:::

:::formula[Media y varianza con deriva favorable]
$$
\mathbb{E}[\tau_a] = \frac{a}{\mu}, \qquad \operatorname{Var}(\tau_a) = \frac{a\sigma^2}{\mu^3}, \qquad \mu > 0
$$

- $a$: nivel; $\mu$: deriva positiva; $\sigma$: volatilidad.
:::

:::formula[Probabilidad de llegar con deriva desfavorable]
$$
P(\tau_a < \infty) = e^{2\mu a/\sigma^2}, \qquad \mu < 0
$$

- $\mu < 0$: deriva que aleja del nivel.
- $a > 0$: nivel; $\sigma$: volatilidad.
:::
