---
id: ecuaciones-diferenciales-estocasticas
titulo: Ecuaciones diferenciales estocásticas
titulo_en: Stochastic differential equations
alias:
  - EDE
  - SDE
  - ecuación de Itô
  - procesos de difusión
modulo: 10
submodulo: '10.7'
orden: 11
nivel: avanzado
prerrequisitos:
  - lema-de-ito
etiquetas:
  - cálculo estocástico
  - ecuaciones diferenciales
  - difusiones
  - modelos dinámicos
resumen: >
  Ecuaciones dX_t = a(X_t) dt + b(X_t) dW_t que describen un sistema con una tendencia determinista y ruido
  continuo. Su solución es un proceso de difusión cuya densidad evoluciona en el tiempo.
formula: 'dX_t = a(t, X_t)\, dt + b(t, X_t)\, dW_t \quad\Longleftrightarrow\quad X_t = X_0 + \int_0^t a(s, X_s)\, ds + \int_0^t b(s, X_s)\, dW_s'
visualizacion:
  componente: SDELab
  parametros:
    modo: ede
    modelo: doble-pozo
    inicial: 0
    sigma: 0.5
    trayectorias: 800
referencias:
  - clave: oksendal
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una ecuación diferencial ordinaria como $x' = -x$ describe un sistema que se mueve de manera determinista: dado el punto de partida, la trayectoria está fijada. Muchos sistemas reales reciben además empujones aleatorios continuos: la temperatura de una habitación con un termostato y corrientes de aire, la concentración de una proteína en una célula, el tipo de interés de un banco central. Una ecuación diferencial estocástica suma a la tendencia un término de ruido proporcional a $dW_t$.

La solución ya no es una curva, sino una familia de trayectorias, una por cada realización del ruido. Lo que se puede predecir es su distribución: cómo se mueve el centro de la nube y cómo se ensancha o se deforma. La deriva $a$ empuja la nube y la difusión $b$ la dispersa, con una intensidad que puede depender del lugar.

Con una deriva que tiene dos puntos de equilibrio, como $x - x^3$, el ruido produce algo que la ecuación determinista no tiene: la nube se parte en dos y las trayectorias saltan de vez en cuando de un pozo al otro.

## Definición

:::definicion[Ecuación diferencial estocástica]
Una ecuación diferencial estocástica de Itô es
$$
dX_t = a(t, X_t)\, dt + b(t, X_t)\, dW_t, \qquad X_0 = x_0,
$$
y una solución fuerte es un proceso adaptado y continuo que cumple
$$
X_t = x_0 + \int_0^t a(s, X_s)\, ds + \int_0^t b(s, X_s)\, dW_s
$$
para todo $t$, con la segunda integral en el sentido de Itô.
:::

:::teorema[Existencia y unicidad]
Si $a$ y $b$ son Lipschitz en $x$, $|a(t, x) - a(t, y)| + |b(t, x) - b(t, y)| \le K|x - y|$, y crecen a lo más linealmente, $|a(t, x)| + |b(t, x)| \le K(1 + |x|)$, la ecuación tiene una única solución fuerte con $\mathbb{E}[\sup_{t \le T} X_t^2] < \infty$.
:::

:::nota[Qué significa cada símbolo]
- $X_t$: estado del sistema en el tiempo $t$.
- $a(t, x)$: deriva, la velocidad media de cambio en el estado $x$.
- $b(t, x)$: difusión, la intensidad del ruido en el estado $x$.
- $W_t$: movimiento browniano; $dW_t$, su incremento.
- $x_0$: valor inicial.
- $K$: constante de Lipschitz y de crecimiento.
- $\sup_{t \le T}$: máximo sobre el intervalo $[0, T]$.
:::

## Cómo usar la visualización

Se integran muchas soluciones de la ecuación con el método de Euler-Maruyama en una rejilla fina; unas cuantas se destacan en color. La línea vertical marca el tiempo actual y, a la derecha, el histograma muestra la distribución de todas las soluciones en ese tiempo. Cuando se conocen la media y la varianza exactas, el panel las compara con las simuladas.

El selector elige el modelo: browniano geométrico, Ornstein-Uhlenbeck o doble pozo. Se controlan el valor inicial, la intensidad del ruido y el número de trayectorias.

Experimentos sugeridos:

- En el doble pozo con $X_0 = 0$, observa que el histograma se parte en dos jorobas alrededor de $-1$ y $1$.
- Cambia a Ornstein-Uhlenbeck desde $X_0 = 2$ y verifica que la media decae hacia 0 y la varianza se estabiliza.
- En el doble pozo, baja $\sigma$ a 0.2 y observa que las trayectorias casi nunca cambian de pozo.

## Ejemplo

La temperatura de una habitación, medida como desviación de la del termostato, sigue la ecuación de Ornstein-Uhlenbeck $dX_t = -1.5 X_t\, dt + 0.5\, dW_t$ con $X_0 = 2$ grados y $t$ en horas.

1. Sin ruido, $x' = -1.5 x$ da $x(t) = 2 e^{-1.5 t}$.
2. Con ruido, por el lema de Itô aplicado a $e^{1.5 t} X_t$: $X_t = 2 e^{-1.5 t} + 0.5 \int_0^t e^{-1.5 (t - s)}\, dW_s$.
3. Media en $t = 1$: $2 e^{-1.5} = 0.446$ grados.
4. Varianza en $t = 1$: $0.25 \cdot \frac{1 - e^{-3}}{3} = 0.0792$, desviación 0.28.
5. A largo plazo: media 0 y varianza $0.25/3 = 0.0833$, desviación 0.29 grados.

:::figura[El ejemplo del termostato con Ornstein-Uhlenbeck desde 2 grados: la media de las soluciones decae como 2e^(-1.5t) y la varianza se estabiliza cerca de 0.083.]{componente="SDELab"}
```yaml
modo: ede
modelo: ornstein-uhlenbeck
inicial: 2
sigma: 0.5
trayectorias: 800
```
:::

## Propiedades

- **Propiedad de Markov.** La solución es un proceso de Markov: su futuro depende del pasado solo a través del estado actual.
- **Densidad.** Si existe, la densidad $p(t, x)$ de $X_t$ satisface la ecuación de Fokker-Planck.
- **Generador.** El operador $\mathcal{L} f = a f' + \tfrac{1}{2} b^2 f''$ describe la evolución de $\mathbb{E}[f(X_t)]$: $\frac{d}{dt}\mathbb{E}[f(X_t)] = \mathbb{E}[\mathcal{L} f(X_t)]$.
- **Soluciones explícitas.** Solo algunas ecuaciones se resuelven en forma cerrada, como el browniano geométrico y Ornstein-Uhlenbeck; las demás se simulan con esquemas numéricos.

:::figura[Propiedad del ruido multiplicativo: en el browniano geométrico desde 1, el ruido crece con el nivel y la distribución se vuelve cada vez más asimétrica.]{componente="SDELab"}
```yaml
modo: ede
modelo: geometrico
inicial: 1
sigma: 0.4
trayectorias: 800
```
:::

## Errores comunes

- **Dividir entre $dt$.** $dW_t/dt$ no existe; la ecuación es una forma abreviada de la ecuación integral.
- **Confundir la interpretación de Itô con la de Stratonovich.** Con difusión que depende de $x$, las dos interpretaciones dan procesos distintos; la conversión agrega a la deriva el término $\tfrac{1}{2} b\, b'$.
- **Esperar que el ruido solo agregue dispersión alrededor de la solución determinista.** En el doble pozo con $X_0 = 0$, la solución determinista se queda en 0, pero las estocásticas se van a los pozos en $\pm 1$.

:::figura[Error común: el ruido no solo dispersa. En el doble pozo con poco ruido desde 0.3, la solución determinista iría a 1, pero algunas trayectorias caen al pozo en -1 y casi no regresan.]{componente="SDELab"}
```yaml
modo: ede
modelo: doble-pozo
inicial: 0.3
sigma: 0.25
trayectorias: 800
```
:::

## Conexiones

Se definen con la [[integral-de-ito]] y se resuelven con el [[lema-de-ito]]. Casos particulares son el [[movimiento-browniano-con-deriva]], el [[movimiento-browniano-geometrico]], el [[proceso-de-ornstein-uhlenbeck]] y el [[proceso-de-cox-ingersoll-ross]]. Se simulan con el [[metodo-de-euler-maruyama]] y el [[metodo-de-milstein]], y su densidad evoluciona según la [[ecuacion-de-fokker-planck]].

## Formulario

:::formula[Ecuación diferencial estocástica]
$$
dX_t = a(t, X_t)\, dt + b(t, X_t)\, dW_t
$$

- $a$: deriva; $b$: difusión.
- $dW_t$: incremento browniano.
:::

:::formula[Forma integral]
$$
X_t = x_0 + \int_0^t a(s, X_s)\, ds + \int_0^t b(s, X_s)\, dW_s
$$

- $x_0$: valor inicial.
- La primera integral es ordinaria y la segunda es de Itô.
:::

:::formula[Generador]
$$
\mathcal{L} f(x) = a(x) f'(x) + \tfrac{1}{2} b(x)^2 f''(x)
$$

- $f$: función de prueba con dos derivadas.
- $a$, $b$: deriva y difusión sin dependencia del tiempo.
:::

:::formula[Solución de Ornstein-Uhlenbeck del ejemplo]
$$
X_t = x_0 e^{-\theta t} + \sigma \int_0^t e^{-\theta (t - s)}\, dW_s
$$

- $\theta = 1.5$: velocidad de regreso; $\sigma = 0.5$: intensidad del ruido.
- $x_0 = 2$: valor inicial.
:::
