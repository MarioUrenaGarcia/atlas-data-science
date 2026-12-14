---
id: teorema-de-girsanov
titulo: Teorema de Girsanov
titulo_en: Girsanov theorem
alias:
  - cambio de medida
  - derivada de Radon-Nikodym
  - medida equivalente
modulo: 10
submodulo: '10.7'
orden: 17
nivel: avanzado
prerrequisitos:
  - lema-de-ito
  - movimiento-browniano-con-deriva
etiquetas:
  - cambio de medida
  - cálculo estocástico
  - muestreo por importancia
  - finanzas
resumen: >
  Al ponderar cada trayectoria del movimiento browniano con Z_T = exp(θW_T - θ²T/2), se obtiene una nueva
  medida bajo la cual W_t - θt es otra vez un movimiento browniano: cambiar la medida cambia la deriva.
formula: '\frac{dQ}{dP}\Big|_{\mathcal{F}_T} = \exp\!\Big(\theta W_T - \tfrac{1}{2}\theta^2 T\Big) \ \Longrightarrow\ \tilde{W}_t = W_t - \theta t \text{ es browniano bajo } Q'
visualizacion:
  componente: PricingLab
  parametros:
    modo: girsanov
    theta: 1
    trayectorias: 2000
referencias:
  - clave: oksendal
  - clave: durrett
publicado: true
---

## Intuición

Se simulan muchas trayectorias de un movimiento browniano sin deriva. Ahora se le asigna a cada trayectoria un peso: más peso a las que terminan arriba, menos a las que terminan abajo, con la regla $Z_T = e^{\theta W_T - \theta^2 T/2}$. Si se recalculan todas las estadísticas usando esos pesos, las trayectorias parecen tener deriva $\theta$: su promedio ponderado al final es $\theta T$ y su histograma ponderado es una normal centrada en $\theta T$. Pero las trayectorias no cambiaron; solo cambió cuánto cuenta cada una.

El teorema de Girsanov dice que esta ilusión es exacta y completa: bajo la medida ponderada, el proceso $W_t - \theta t$ es un movimiento browniano en todos los aspectos, no solo en su media final. La volatilidad no cambia, porque la variación cuadrática de cada trayectoria es la misma; lo único que se puede cambiar así es la deriva.

Esta idea tiene dos usos centrales. En finanzas, permite pasar a la medida neutral al riesgo, donde todos los activos crecen a la tasa libre de riesgo. En simulación, permite muestrear con una deriva conveniente y corregir con los pesos, lo que se llama muestreo por importancia.

## Definición

:::teorema[Teorema de Girsanov]
Sea $W$ un movimiento browniano bajo $P$ y $\theta_t$ un proceso adaptado con $\mathbb{E}_P\big[\exp\big(\tfrac{1}{2}\int_0^T \theta_t^2\, dt\big)\big] < \infty$ (condición de Novikov). Sea
$$
Z_T = \exp\!\Big(\int_0^T \theta_t\, dW_t - \frac{1}{2}\int_0^T \theta_t^2\, dt\Big)
$$
y $Q$ la medida con $dQ = Z_T\, dP$. Entonces $Q$ es una medida de probabilidad equivalente a $P$ y
$$
\tilde{W}_t = W_t - \int_0^t \theta_s\, ds
$$
es un movimiento browniano bajo $Q$.
:::

Con $\theta$ constante, $Z_T = e^{\theta W_T - \theta^2 T/2}$, y para cualquier variable $X$ que dependa de la trayectoria hasta $T$, $\mathbb{E}_Q[X] = \mathbb{E}_P[Z_T X]$.

:::nota[Qué significa cada símbolo]
- $P$: medida original; $Q$: medida nueva.
- $W$: movimiento browniano bajo $P$.
- $\theta_t$: deriva que adquiere $W$ bajo $Q$; $\theta$ si es constante.
- $Z_T = dQ/dP$: derivada de Radon-Nikodym, el peso de cada trayectoria.
- $\mathcal{F}_T$: información hasta $T$.
- $\tilde{W}_t$: proceso que es movimiento browniano bajo $Q$.
- $\mathbb{E}_P$, $\mathbb{E}_Q$: esperanzas bajo cada medida.
:::

## Cómo usar la visualización

Se simulan trayectorias bajo $P$ y cada una se sombrea según su peso $Z_T$: las más oscuras pesan más bajo $Q$. Abajo, el histograma de $W_T$ sin pesos se compara con la normal centrada en 0, y el histograma ponderado con la normal centrada en $\theta T$. Al reproducir se usan cada vez más trayectorias y el panel muestra el peso medio, que debe ser 1, las medias bajo cada medida y el tamaño efectivo de la muestra ponderada.

Se controla la deriva $\theta$ de la nueva medida.

Experimentos sugeridos:

- Con $\theta = 1$, verifica que la media ponderada de $W_T$ se acerca a 1 y el peso medio a 1.
- Sube $\theta$ a 2 y observa que el tamaño efectivo cae por debajo del 10 % de las trayectorias: pocas trayectorias cargan casi todo el peso.
- Pon $\theta$ negativa y observa que ahora pesan más las trayectorias que terminan abajo.

## Ejemplo

Con $\theta = 1$ y $T = 1$ se calcula la probabilidad bajo $Q$ de que $W_1 > 1$.

1. Bajo $P$, $W_1 \sim \mathcal{N}(0, 1)$ y $P(W_1 > 1) = 0.159$.
2. Peso de cada trayectoria: $Z_1 = e^{W_1 - 1/2}$; por ejemplo, una trayectoria que termina en $W_1 = 1.5$ pesa $e^{1} = 2.72$.
3. Bajo $Q$, $W_1 = \tilde{W}_1 + 1$ con $\tilde{W}_1 \sim \mathcal{N}(0, 1)$, así que $Q(W_1 > 1) = P(\tilde{W}_1 > 0) = 0.5$.
4. Con pesos: $\mathbb{E}_P[Z_1 \mathbf{1}\{W_1 > 1\}] = \int_1^\infty e^{w - 1/2}\varphi(w)\, dw = \int_1^\infty \varphi(w - 1)\, dw = 0.5$.
5. Tamaño efectivo: $\mathbb{E}_P[Z_1^2] = e^{\theta^2 T} = e$, así que de cada 1000 trayectorias rinden como $1000/e = 368$.

:::figura[El ejemplo con θ = 1: el histograma ponderado se centra en 1, el peso medio se acerca a 1 y el tamaño efectivo ronda el 40 % de las trayectorias, cerca del valor teórico e^-1 = 37 %.]{componente="PricingLab"}
```yaml
modo: girsanov
theta: 1
trayectorias: 4000
```
:::

## Propiedades

- **Solo cambia la deriva.** La variación cuadrática se calcula trayectoria por trayectoria y no depende de la medida; la volatilidad no se puede cambiar con un cambio de medida equivalente.
- **Equivalencia.** $P$ y $Q$ tienen los mismos eventos de probabilidad cero.
- **Martingala exponencial.** $Z_t = e^{\theta W_t - \theta^2 t/2}$ es una martingala positiva con $\mathbb{E}_P[Z_t] = 1$.
- **Medida neutral al riesgo.** En el modelo de Black-Scholes, con $\theta = (r - \mu)/\sigma$, el precio descontado es martingala bajo $Q$.
- **Muestreo por importancia.** Para estimar probabilidades raras bajo $P$, se simula bajo $Q$, donde el evento es frecuente, y se multiplica por $1/Z_T$.

:::figura[Propiedad del costo del cambio de medida: con θ = 2 el tamaño efectivo cae a una fracción pequeña y el histograma ponderado se vuelve irregular.]{componente="PricingLab"}
```yaml
modo: girsanov
theta: 2
trayectorias: 4000
```
:::

## Errores comunes

- **Pensar que las trayectorias cambian.** Las trayectorias son las mismas; cambian las probabilidades que se les asignan.
- **Intentar cambiar la volatilidad con un cambio de medida.** Dos movimientos brownianos con volatilidades distintas dan medidas mutuamente singulares.
- **Usar derivas grandes en muestreo por importancia.** El tamaño efectivo $M e^{-\theta^2 T}$ cae muy rápido; con $\theta$ grande unas pocas trayectorias dominan y la estimación se vuelve inestable.

:::figura[Error común: con θ negativa grande, unas pocas trayectorias que terminan muy abajo cargan casi todo el peso.]{componente="PricingLab"}
```yaml
modo: girsanov
theta: -1.5
trayectorias: 2000
```
:::

## Conexiones

Usa la martingala exponencial que da el [[lema-de-ito]] y transforma un [[movimiento-browniano]] en un [[movimiento-browniano-con-deriva]]. Es el paso que lleva a la medida neutral al riesgo del [[modelo-de-black-scholes]] y la base teórica del muestreo por importancia, que también aparece en el [[filtro-de-particulas]]. La [[formula-de-feynman-kac]] se interpreta bajo la medida que da este teorema.

## Formulario

:::formula[Derivada de Radon-Nikodym]
$$
Z_T = \frac{dQ}{dP} = \exp\!\Big(\theta W_T - \tfrac{1}{2}\theta^2 T\Big)
$$

- $\theta$: deriva que adquiere $W$ bajo $Q$.
- $W_T$: valor del movimiento browniano en $T$.
:::

:::formula[Nuevo movimiento browniano]
$$
\tilde{W}_t = W_t - \theta t
$$

- $\tilde{W}$: movimiento browniano bajo $Q$.
:::

:::formula[Cambio de esperanza]
$$
\mathbb{E}_Q[X] = \mathbb{E}_P[Z_T X]
$$

- $X$: variable que depende de la trayectoria hasta $T$.
:::

:::formula[Tamaño efectivo del muestreo ponderado]
$$
\mathbb{E}_P[Z_T^2] = e^{\theta^2 T}, \qquad M_{\text{ef}} \approx M e^{-\theta^2 T}
$$

- $M$: número de trayectorias simuladas; $M_{\text{ef}}$: tamaño efectivo.
:::
