---
id: modelo-de-black-scholes
titulo: Modelo de Black-Scholes
titulo_en: Black-Scholes model
alias:
  - fórmula de Black-Scholes
  - Black-Scholes-Merton
  - valuación de opciones
modulo: 10
submodulo: '10.7'
orden: 19
nivel: avanzado
prerrequisitos:
  - movimiento-browniano-geometrico
  - teorema-de-girsanov
  - formula-de-feynman-kac
etiquetas:
  - finanzas
  - opciones
  - valuación neutral al riesgo
  - cálculo estocástico
resumen: >
  Modelo en el que el precio de un activo es un browniano geométrico. El precio de una opción europea es el
  valor esperado descontado de su pago bajo la medida neutral al riesgo y tiene fórmula cerrada.
formula: 'C = S_0\, \Phi(d_1) - K e^{-rT}\, \Phi(d_2), \qquad d_{1,2} = \frac{\log(S_0/K) + (r \pm \sigma^2/2)T}{\sigma\sqrt{T}}'
visualizacion:
  componente: PricingLab
  parametros:
    modo: black-scholes
    precio: 100
    ejercicio: 100
    tasa: 0.05
    volatilidad: 0.2
    vencimiento: 1
    muestras: 10000
referencias:
  - clave: oksendal
  - clave: tsay
publicado: true
---

## Intuición

Una opción de compra europea da el derecho, no la obligación, de comprar un activo a un precio fijo $K$ en una fecha futura $T$. Al vencimiento vale $\max(S_T - K, 0)$: si el activo vale más que $K$, se ejerce y se gana la diferencia; si no, no se ejerce. ¿Cuánto debe costar hoy?

La respuesta de Black, Scholes y Merton es sorprendente: no depende de la tendencia esperada del activo, solo de su volatilidad. La razón es que se puede construir una cartera de acciones y bonos, ajustada continuamente, que reproduce exactamente el pago de la opción. El costo de esa cartera es el precio, y en el ajuste continuo la deriva del activo se cancela.

Matemáticamente, el resultado equivale a calcular el valor esperado del pago bajo una medida, la neutral al riesgo, en la que el activo crece a la tasa libre de riesgo $r$, y descontarlo a esa tasa. El teorema de Girsanov justifica el cambio de medida y la fórmula de Feynman-Kac lo conecta con una ecuación en derivadas parciales.

## Definición

:::definicion[Modelo de Black-Scholes]
El precio del activo sigue $dS_t = \mu S_t\, dt + \sigma S_t\, dW_t$ y existe un bono sin riesgo con tasa $r$. Bajo la medida neutral al riesgo $Q$, $dS_t = r S_t\, dt + \sigma S_t\, d\tilde{W}_t$, y el precio de un derivado con pago $h(S_T)$ es
$$
V_0 = e^{-rT}\, \mathbb{E}_Q[h(S_T)].
$$
Para una opción de compra, $h(s) = \max(s - K, 0)$ y
$$
C = S_0\, \Phi(d_1) - K e^{-rT}\, \Phi(d_2), \qquad d_1 = \frac{\log(S_0/K) + (r + \sigma^2/2)T}{\sigma\sqrt{T}}, \qquad d_2 = d_1 - \sigma\sqrt{T}.
$$
:::

El precio $V(S, t)$ satisface la ecuación de Black-Scholes $\partial_t V + r S\, \partial_S V + \tfrac{1}{2}\sigma^2 S^2 \partial_S^2 V - r V = 0$, y la opción de venta se obtiene por paridad: $P = C - S_0 + K e^{-rT}$.

:::nota[Qué significa cada símbolo]
- $S_t$: precio del activo; $S_0$: precio actual.
- $\mu$: rendimiento esperado del activo, que no aparece en el precio.
- $\sigma$: volatilidad.
- $r$: tasa libre de riesgo, continua.
- $K$: precio de ejercicio; $T$: vencimiento en años.
- $Q$: medida neutral al riesgo; $\tilde{W}$: movimiento browniano bajo $Q$.
- $\Phi$: distribución normal estándar; $d_1$, $d_2$: argumentos de la fórmula.
- $C$, $P$: precios de las opciones de compra y de venta.
:::

## Cómo usar la visualización

El panel izquierdo traza el precio de la opción de compra contra el precio actual del activo para tres plazos: el vencimiento completo, la mitad y una décima parte; la línea discontinua es el pago al vencimiento. El punto marca el precio actual. El panel derecho acumula el histograma de precios finales simulados bajo la medida neutral al riesgo, con el precio de ejercicio marcado, y el panel de valores compara el promedio de pagos descontados con la fórmula, además de $d_1$, $d_2$, la delta y la opción de venta.

Se controlan el precio actual, el precio de ejercicio, la volatilidad, la tasa y el vencimiento.

Experimentos sugeridos:

- Con los valores iniciales, verifica que el promedio de Monte Carlo se acerca a 10.45.
- Acorta el vencimiento y observa que la curva de precio se acerca al pago $\max(S - K, 0)$.
- Duplica la volatilidad y observa que el precio sube aunque la tasa no cambie.

## Ejemplo

Una acción vale $S_0 = 100$; la opción de compra tiene $K = 100$, $T = 1$ año, $r = 0.05$ y $\sigma = 0.2$.

1. $d_1 = \frac{\log(1) + (0.05 + 0.02) \cdot 1}{0.2} = 0.35$ y $d_2 = 0.35 - 0.2 = 0.15$.
2. $\Phi(0.35) = 0.6368$ y $\Phi(0.15) = 0.5596$.
3. $C = 100 \cdot 0.6368 - 100\, e^{-0.05} \cdot 0.5596 = 63.68 - 53.23 = 10.45$.
4. Opción de venta por paridad: $P = 10.45 - 100 + 95.12 = 5.57$.
5. Delta: $\Phi(d_1) = 0.637$, el número de acciones que replica la opción; la probabilidad neutral al riesgo de ejercer es $\Phi(d_2) = 0.560$.

:::figura[El ejemplo con S₀ = K = 100, σ = 0.2, r = 0.05 y un año: el promedio de pagos descontados converge a 10.45 y cerca del 56 % de los precios finales supera K.]{componente="PricingLab"}
```yaml
modo: black-scholes
precio: 100
ejercicio: 100
tasa: 0.05
volatilidad: 0.2
vencimiento: 1
muestras: 20000
```
:::

## Propiedades

- **Independencia de la deriva.** El precio no depende de $\mu$, solo de $\sigma$, $r$, $S_0$, $K$ y $T$.
- **Delta y cobertura.** $\partial C/\partial S = \Phi(d_1)$ es la cantidad de acciones de la cartera que replica la opción.
- **Monotonía.** El precio de la compra crece con $S_0$, $\sigma$, $T$ y $r$, y decrece con $K$.
- **Cotas.** $\max(S_0 - K e^{-rT}, 0) \le C \le S_0$.
- **Ecuación de Black-Scholes.** Es la ecuación de Feynman-Kac para la difusión neutral al riesgo del precio.

:::figura[Propiedad de valor temporal: con una opción fuera del dinero, S₀ = 50 y K = 55 a seis meses con σ = 0.3, el precio es positivo aunque el pago inmediato sería cero.]{componente="PricingLab"}
```yaml
modo: black-scholes
precio: 50
ejercicio: 55
tasa: 0.03
volatilidad: 0.3
vencimiento: 0.5
muestras: 10000
```
:::

## Errores comunes

- **Usar el rendimiento esperado del activo en lugar de la tasa libre de riesgo.** El precio de replicación usa $r$; el rendimiento $\mu$ se cancela.
- **Leer $\Phi(d_2)$ como la probabilidad real de ejercicio.** Es la probabilidad bajo la medida neutral al riesgo, no bajo la medida real.
- **Aplicar la fórmula a opciones americanas o a activos con saltos.** La fórmula supone ejercicio solo al vencimiento, volatilidad constante y trayectorias continuas.

:::figura[Error común: confundir volatilidad con tendencia. Con σ = 0.6 el precio de la opción sube a cerca de 25.5, más del doble que con σ = 0.2, aunque la tasa y el resto de datos sean los mismos.]{componente="PricingLab"}
```yaml
modo: black-scholes
precio: 100
ejercicio: 100
tasa: 0.05
volatilidad: 0.6
vencimiento: 1
muestras: 10000
```
:::

## Conexiones

Modela el precio con un [[movimiento-browniano-geometrico]], cambia a la medida neutral al riesgo con el [[teorema-de-girsanov]] y obtiene su ecuación con la [[formula-de-feynman-kac]] y el [[lema-de-ito]]. El precio por simulación es una aplicación de la [[estimacion-de-probabilidades-por-simulacion-monte-carlo|simulación Monte Carlo]], y los saltos que el modelo ignora se estudian con los [[procesos-de-levy]].

## Formulario

:::formula[Opción de compra]
$$
C = S_0\, \Phi(d_1) - K e^{-rT}\, \Phi(d_2)
$$

- $S_0$: precio actual; $K$: ejercicio; $r$: tasa; $T$: vencimiento.
- $\Phi$: distribución normal estándar.
:::

:::formula[Argumentos de la fórmula]
$$
d_1 = \frac{\log(S_0/K) + (r + \sigma^2/2)T}{\sigma\sqrt{T}}, \qquad d_2 = d_1 - \sigma\sqrt{T}
$$

- $\sigma$: volatilidad del activo.
:::

:::formula[Paridad compra-venta]
$$
C - P = S_0 - K e^{-rT}
$$

- $P$: precio de la opción de venta con el mismo ejercicio y vencimiento.
:::

:::formula[Valuación neutral al riesgo]
$$
V_0 = e^{-rT}\, \mathbb{E}_Q[h(S_T)], \qquad S_T = S_0\, e^{(r - \sigma^2/2)T + \sigma\sqrt{T} Z}
$$

- $h$: pago del derivado al vencimiento.
- $Z$: normal estándar; $Q$: medida neutral al riesgo.
:::

:::formula[Ecuación de Black-Scholes]
$$
\frac{\partial V}{\partial t} + r S \frac{\partial V}{\partial S} + \frac{1}{2}\sigma^2 S^2 \frac{\partial^2 V}{\partial S^2} - r V = 0
$$

- $V(S, t)$: precio del derivado como función del precio del activo y del tiempo.
:::
