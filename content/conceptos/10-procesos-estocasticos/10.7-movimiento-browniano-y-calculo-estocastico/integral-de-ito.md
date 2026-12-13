---
id: integral-de-ito
titulo: Integral de Itô
titulo_en: Itô integral
alias:
  - integral estocástica
  - integral de Itô respecto al movimiento browniano
  - integral de Stratonovich
modulo: 10
submodulo: '10.7'
orden: 9
nivel: avanzado
prerrequisitos:
  - variacion-cuadratica
  - martingala
etiquetas:
  - cálculo estocástico
  - integral estocástica
  - movimiento browniano
  - martingalas
resumen: >
  Integral de un proceso adaptado respecto al movimiento browniano, definida como límite de sumas que evalúan
  el integrando al inicio de cada intervalo. Produce martingalas y cumple la isometría de Itô.
formula: '\int_0^T H_t\, dW_t = \lim_{n \to \infty} \sum_{k=1}^{n} H_{t_{k-1}}\big(W_{t_k} - W_{t_{k-1}}\big), \qquad \int_0^T W_t\, dW_t = \tfrac{1}{2}\big(W_T^2 - T\big)'
visualizacion:
  componente: ItoLemma
  parametros:
    modo: integral
    horizonte: 1
    nivelMaximo: 12
referencias:
  - clave: oksendal
  - clave: durrett
publicado: true
---

## Intuición

Un inversionista mantiene $H_t$ acciones de un activo cuyo precio sigue un movimiento browniano $W_t$. Su ganancia en un intervalo corto es la cantidad de acciones por el cambio del precio. La ganancia total es la suma de esas contribuciones, y en el límite de intervalos muy cortos es la integral $\int_0^T H_t\, dW_t$.

Con funciones suaves no importaría en qué punto de cada intervalo se evalúa $H$: izquierda, centro o derecha dan el mismo límite. Con el movimiento browniano sí importa. Si $H_t = W_t$, la suma con el extremo derecho y la suma con el extremo izquierdo difieren exactamente en la suma de los cuadrados de los incrementos, que no se anula: tiende a $T$, la variación cuadrática.

La elección de Itô es el extremo izquierdo, y tiene una razón práctica: el inversionista decide cuántas acciones tener antes de ver el siguiente cambio de precio. Con esa elección la ganancia de un juego justo sigue siendo justa, es decir, la integral es una martingala. El precio es que las reglas del cálculo cambian: $\int_0^T W_t\, dW_t$ no vale $W_T^2/2$, sino $(W_T^2 - T)/2$.

## Definición

:::definicion[Integral de Itô]
Sea $H$ un proceso adaptado a la filtración del movimiento browniano con $\mathbb{E}\big[\int_0^T H_t^2\, dt\big] < \infty$. La integral de Itô es el límite en media cuadrática
$$
\int_0^T H_t\, dW_t = \lim_{\|\Pi\| \to 0} \sum_{k=1}^{n} H_{t_{k-1}}\big(W_{t_k} - W_{t_{k-1}}\big),
$$
donde $\Pi = \{0 = t_0 < \dots < t_n = T\}$ es una partición y el integrando se evalúa en el extremo izquierdo de cada intervalo.
:::

Si en lugar del extremo izquierdo se usa el punto medio, $\tfrac{1}{2}(H_{t_{k-1}} + H_{t_k})$, se obtiene la integral de Stratonovich, que respeta la regla de la cadena ordinaria pero no produce martingalas.

:::nota[Qué significa cada símbolo]
- $H_t$: integrando, un proceso cuyo valor en $t$ se conoce con la información hasta $t$.
- $W_t$: movimiento browniano.
- $\Pi$: partición de $[0, T]$; $\|\Pi\|$: longitud de su intervalo más largo.
- $t_{k-1}$: extremo izquierdo del intervalo $k$.
- $W_{t_k} - W_{t_{k-1}}$: incremento del movimiento browniano en el intervalo $k$.
- $T$: horizonte de integración.
- $n$: número de intervalos.
:::

## Cómo usar la visualización

Se fija una trayectoria y se calculan sumas de Riemann de $\int_0^T W_t\, dW_t$ en particiones que se duplican en cada paso. El panel izquierdo muestra la trayectoria y el valor del integrando al inicio de cada intervalo. El derecho muestra la integral de Itô acumulada en el tiempo, que coincide con $(W_t^2 - t)/2$ y se separa de $W_t^2/2$, la respuesta del cálculo ordinario. La gráfica inferior traza las sumas con el extremo izquierdo, el punto medio y el extremo derecho contra $n$, cada una con su límite.

Se controlan el horizonte y la partición más fina.

Experimentos sugeridos:

- Observa que las tres sumas se separan conforme $n$ crece y la distancia entre la izquierda y la derecha se estabiliza en $T$.
- Verifica que la suma izquierda se acerca a $(W_T^2 - T)/2$.
- Cambia el horizonte a 4 y observa que la distancia entre la izquierda y la derecha se acerca a 4.

## Ejemplo

Se calcula $\int_0^1 W_t\, dW_t$ con una partición de $n = 4$ intervalos de longitud $0.25$ y valores $W_0 = 0$, $W_{0.25} = 0.3$, $W_{0.5} = -0.2$, $W_{0.75} = 0.4$, $W_1 = 0.5$.

1. Incrementos: $0.3$, $-0.5$, $0.6$, $0.1$.
2. Suma de Itô, con el extremo izquierdo: $0 \cdot 0.3 + 0.3 \cdot (-0.5) + (-0.2) \cdot 0.6 + 0.4 \cdot 0.1 = -0.23$.
3. Suma con el extremo derecho: $0.3 \cdot 0.3 + (-0.2)(-0.5) + 0.4 \cdot 0.6 + 0.5 \cdot 0.1 = 0.48$.
4. Su diferencia es la suma de cuadrados de los incrementos: $0.09 + 0.25 + 0.36 + 0.01 = 0.71$; con particiones finas tiende a $T = 1$.
5. La suma de Itô es exactamente $\tfrac{1}{2}(W_1^2 - 0.71) = \tfrac{1}{2}(0.25 - 0.71) = -0.23$; en el límite, $\tfrac{1}{2}(W_1^2 - 1)$.

:::figura[El ejemplo de la integral de W dW en [0, 1]: la suma izquierda se acerca a (W₁² - 1)/2 y la distancia entre la suma derecha y la izquierda se acerca a 1.]{componente="ItoLemma"}
```yaml
modo: integral
horizonte: 1
nivelMaximo: 12
semilla: 3
```
:::

## Propiedades

- **Media cero.** $\mathbb{E}\big[\int_0^T H_t\, dW_t\big] = 0$.
- **Isometría de Itô.** $\mathbb{E}\Big[\big(\int_0^T H_t\, dW_t\big)^2\Big] = \mathbb{E}\big[\int_0^T H_t^2\, dt\big]$.
- **Martingala.** $M_t = \int_0^t H_s\, dW_s$ es una martingala con variación cuadrática $[M]_t = \int_0^t H_s^2\, ds$.
- **Integrandos deterministas.** Si $H$ es una función determinista $h(t)$, la integral es normal con media 0 y varianza $\int_0^T h(t)^2\, dt$.
- **Relación con Stratonovich.** $\int_0^T H_t \circ dW_t = \int_0^T H_t\, dW_t + \tfrac{1}{2}[H, W]_T$.

:::figura[Propiedad de la diferencia entre puntos de evaluación: con horizonte 4, la distancia entre las sumas derecha e izquierda se acerca a la variación cuadrática 4.]{componente="ItoLemma"}
```yaml
modo: integral
horizonte: 4
nivelMaximo: 12
```
:::

## Errores comunes

- **Calcular $\int_0^T W_t\, dW_t = W_T^2/2$.** Ese es el resultado del cálculo ordinario o de Stratonovich; en el sentido de Itô falta restar $T/2$.
- **Evaluar el integrando en el extremo derecho.** Usa información del futuro y cambia el límite; la integral resultante no es martingala.
- **Pensar que la integral se calcula trayectoria por trayectoria como una integral de Riemann-Stieltjes.** El movimiento browniano tiene variación total infinita y esa construcción no existe; la integral de Itô es un límite en media cuadrática.

:::figura[Error común: confundir la integral de Itô con la del cálculo ordinario. Con una partición más gruesa, de 256 intervalos, ya se ve que la integral acumulada sigue a (W_t² - t)/2 y no a W_t²/2.]{componente="ItoLemma"}
```yaml
modo: integral
horizonte: 2
nivelMaximo: 8
```
:::

## Conexiones

Se construye con la [[variacion-cuadratica]] del [[movimiento-browniano]] y produce una [[martingala]], como la transformada de martingala en tiempo discreto. Es la base del [[lema-de-ito]] y de las [[ecuaciones-diferenciales-estocasticas]], y su convergencia es en [[convergencia-en-media-cuadratica|media cuadrática]].

## Formulario

:::formula[Integral de Itô]
$$
\int_0^T H_t\, dW_t = \lim_{\|\Pi\| \to 0} \sum_{k=1}^{n} H_{t_{k-1}}\big(W_{t_k} - W_{t_{k-1}}\big)
$$

- $H_t$: integrando adaptado.
- $t_{k-1}$: extremo izquierdo de cada intervalo.
- $\|\Pi\|$: tamaño del intervalo más largo de la partición.
:::

:::formula[Integral de W contra dW]
$$
\int_0^T W_t\, dW_t = \tfrac{1}{2}\big(W_T^2 - T\big)
$$

- $W_T$: valor del movimiento browniano en $T$.
- $T$: horizonte, igual a la variación cuadrática.
:::

:::formula[Isometría de Itô]
$$
\mathbb{E}\Big[\Big(\int_0^T H_t\, dW_t\Big)^2\Big] = \mathbb{E}\Big[\int_0^T H_t^2\, dt\Big]
$$

- $H_t$: integrando con segundo momento integrable.
:::

:::formula[Diferencia entre extremos]
$$
\sum_k W_{t_k}\, \Delta W_k - \sum_k W_{t_{k-1}}\, \Delta W_k = \sum_k (\Delta W_k)^2 \to T
$$

- $\Delta W_k$: incremento del intervalo $k$.
- La suma de cuadrados tiende a la variación cuadrática $T$.
:::
