---
id: formula-de-feynman-kac
titulo: Fórmula de Feynman-Kac
titulo_en: Feynman-Kac formula
alias:
  - representación de Feynman-Kac
  - solución probabilística de ecuaciones parabólicas
modulo: 10
submodulo: '10.7'
orden: 18
nivel: avanzado
prerrequisitos:
  - ecuacion-de-fokker-planck
etiquetas:
  - ecuaciones en derivadas parciales
  - valor esperado
  - Monte Carlo
  - finanzas
resumen: >
  La solución de una ecuación parabólica hacia atrás con condición final g es el valor esperado descontado de
  g evaluada al final de las trayectorias de una difusión, lo que permite resolverla simulando.
formula: 'u(x, t) = \mathbb{E}\Big[e^{-r(T - t)}\, g(X_T) \,\Big|\, X_t = x\Big], \qquad \partial_t u + \mu\, \partial_x u + \tfrac{1}{2}\sigma^2 \partial_x^2 u - r u = 0'
visualizacion:
  componente: PricingLab
  parametros:
    modo: feynman-kac
    terminal: rampa
    x: 0
    plazo: 1
    sigma: 1
    tasa: 0.05
    muestras: 4000
referencias:
  - clave: oksendal
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una ecuación del calor describe cómo una temperatura se suaviza con el tiempo. La fórmula de Feynman-Kac dice que su solución tiene una lectura probabilística: la temperatura en un punto es el promedio de las temperaturas iniciales en los lugares a donde llegaría una partícula que se moviera al azar desde ese punto. La difusión de la ecuación es el movimiento browniano de la partícula.

La versión general agrega una deriva, que empuja a la partícula, y un descuento, que reduce el valor con el tiempo, como una tasa de interés. Con esos ingredientes, resolver la ecuación en un punto equivale a simular muchas trayectorias desde ese punto, evaluar la condición final donde terminan, descontar y promediar.

Esto permite resolver ecuaciones en derivadas parciales sin rejillas, aun en muchas dimensiones, y es el puente entre el precio de una opción, que cumple una ecuación de este tipo, y su valor esperado bajo la medida neutral al riesgo.

## Definición

:::teorema[Fórmula de Feynman-Kac]
Sea $u(x, t)$ la solución de
$$
\frac{\partial u}{\partial t} + a(x)\frac{\partial u}{\partial x} + \frac{1}{2} b(x)^2 \frac{\partial^2 u}{\partial x^2} - r\, u = 0, \qquad u(x, T) = g(x),
$$
con crecimiento a lo más polinomial. Entonces
$$
u(x, t) = \mathbb{E}\Big[e^{-r(T - t)}\, g(X_T) \,\Big|\, X_t = x\Big],
$$
donde $X$ resuelve $dX_s = a(X_s)\, ds + b(X_s)\, dW_s$.
:::

La prueba aplica el lema de Itô a $e^{-r s} u(X_s, s)$: la ecuación anula su término en $ds$, así que es una martingala y su valor en $t$ es la esperanza de su valor en $T$.

:::nota[Qué significa cada símbolo]
- $u(x, t)$: solución de la ecuación en el punto $x$ y el tiempo $t$.
- $a(x)$, $b(x)$: deriva y difusión de la ecuación diferencial estocástica asociada.
- $r$: tasa de descuento.
- $g$: condición final en el tiempo $T$.
- $X_T$: valor final de la difusión que parte de $x$ en el tiempo $t$.
- $T - t$: plazo restante.
- $W$: movimiento browniano.
:::

## Cómo usar la visualización

Con deriva cero y difusión constante, la solución tiene forma cerrada para tres condiciones finales: indicadora, cuadrática y rampa. El panel izquierdo traza la condición final $g$ en línea discontinua y la solución $u(x, 0)$ en línea continua; sobre el punto elegido aparece la estimación de Monte Carlo con su intervalo del 95 %. El derecho muestra el promedio acumulado de Monte Carlo contra el número de muestras, que se acerca a la solución exacta. El panel da los dos valores y el error.

Se controlan la condición final, el punto inicial, el plazo, la volatilidad y la tasa de descuento.

Experimentos sugeridos:

- Con la rampa en $x = 0$, verifica que el promedio de Monte Carlo se acerca a 0.379.
- Alarga el plazo y observa que la solución se suaviza más y se aleja de la rampa.
- Cambia a la condición cuadrática y verifica que $u(x, 0) = e^{-rT}(x^2 + \sigma^2 T)$.

## Ejemplo

Con deriva 0, $\sigma = 1$, $r = 0.05$, $T = 1$ y la condición final $g(x) = \max(x, 0)$, se calcula $u(0, 0)$.

1. Por Feynman-Kac: $u(0, 0) = e^{-0.05}\, \mathbb{E}[\max(W_1, 0)]$.
2. $\mathbb{E}[\max(W_1, 0)] = \int_0^\infty w\, \varphi(w)\, dw = \varphi(0) = 1/\sqrt{2\pi} = 0.3989$.
3. Descuento: $e^{-0.05} = 0.9512$.
4. Resultado: $u(0, 0) = 0.9512 \cdot 0.3989 = 0.3795$.
5. Con 4000 muestras, la desviación de $e^{-0.05}\max(W_1, 0)$ es cercana a 0.55, y el intervalo del 95 % tiene semiancho de alrededor de $1.96 \cdot 0.55/\sqrt{4000} = 0.017$.

:::figura[El ejemplo de la rampa en x = 0: el promedio de Monte Carlo converge a la solución exacta 0.3795 y el intervalo del 95 % la contiene.]{componente="PricingLab"}
```yaml
modo: feynman-kac
terminal: rampa
x: 0
plazo: 1
sigma: 1
tasa: 0.05
muestras: 4000
```
:::

## Propiedades

- **Sin rejilla.** El costo de Monte Carlo no crece exponencialmente con la dimensión, a diferencia de los métodos de diferencias finitas.
- **Error de Monte Carlo.** El error estadístico decrece como $1/\sqrt{M}$ con $M$ muestras.
- **Potencial general.** Con una tasa que depende del estado, $r(x)$, el descuento es $\exp\big(-\int_t^T r(X_s)\, ds\big)$.
- **Precio de opciones.** Con la difusión del precio bajo la medida neutral al riesgo, la fórmula da la ecuación de Black-Scholes y su solución.

:::figura[Propiedad del suavizado con el plazo: con la condición indicadora y plazo 3, la solución es una curva suave en forma de S, muy distinta del escalón final.]{componente="PricingLab"}
```yaml
modo: feynman-kac
terminal: indicadora
x: 0.5
plazo: 3
sigma: 1
tasa: 0.05
muestras: 4000
```
:::

## Errores comunes

- **Olvidar el descuento.** Sin el factor $e^{-r(T - t)}$ se resuelve otra ecuación, la que no tiene el término $-r u$.
- **Confundir la dirección del tiempo.** La condición es final, en $T$, y la ecuación se resuelve hacia atrás; la difusión, en cambio, corre hacia adelante desde $(x, t)$.
- **Esperar precisión con pocas muestras.** Con 100 muestras el intervalo es diez veces más ancho que con 10000.

:::figura[Error común: pocas muestras. Con 200 muestras de la condición cuadrática, el intervalo de Monte Carlo es ancho y el promedio todavía oscila.]{componente="PricingLab"}
```yaml
modo: feynman-kac
terminal: cuadratica
x: 1
plazo: 1
sigma: 1
tasa: 0.05
muestras: 200
```
:::

## Conexiones

Es la versión con condición final de la ecuación hacia atrás que acompaña a la [[ecuacion-de-fokker-planck]], y se demuestra con el [[lema-de-ito]]. Relaciona las [[ecuaciones-diferenciales-estocasticas]] con las [[derivadas-parciales]], se estima con [[estimacion-de-probabilidades-por-simulacion-monte-carlo|simulación Monte Carlo]] y, junto con el [[teorema-de-girsanov]], da el precio en el [[modelo-de-black-scholes]].

## Formulario

:::formula[Ecuación hacia atrás]
$$
\frac{\partial u}{\partial t} + a(x)\frac{\partial u}{\partial x} + \frac{1}{2} b(x)^2 \frac{\partial^2 u}{\partial x^2} - r\, u = 0, \qquad u(x, T) = g(x)
$$

- $u$: solución; $a$, $b$: deriva y difusión; $r$: descuento; $g$: condición final.
:::

:::formula[Representación de Feynman-Kac]
$$
u(x, t) = \mathbb{E}\Big[e^{-r(T - t)}\, g(X_T) \,\Big|\, X_t = x\Big]
$$

- $X_T$: valor final de la difusión que parte de $x$ en $t$.
:::

:::formula[Estimador de Monte Carlo]
$$
\hat{u} = \frac{1}{M}\sum_{i=1}^{M} e^{-r(T - t)} g\big(X_T^{(i)}\big), \qquad \hat{u} \pm 1.96\,\frac{s}{\sqrt{M}}
$$

- $M$: número de trayectorias; $X_T^{(i)}$: valor final de la trayectoria $i$.
- $s$: desviación estándar muestral de los términos descontados.
:::

:::formula[Soluciones cerradas con deriva cero]
$$
u_{\text{rampa}} = e^{-rT}\big((x - a)\Phi(d) + \sigma\sqrt{T}\varphi(d)\big), \quad u_{\text{cuad}} = e^{-rT}(x^2 + \sigma^2 T), \quad d = \frac{x - a}{\sigma\sqrt{T}}
$$

- $a$: nivel de la rampa; $\Phi$, $\varphi$: distribución y densidad normal estándar.
:::
