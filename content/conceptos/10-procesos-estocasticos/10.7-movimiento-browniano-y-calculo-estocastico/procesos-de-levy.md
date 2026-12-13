---
id: procesos-de-levy
titulo: Procesos de Lévy
titulo_en: Lévy processes
alias:
  - proceso de Lévy
  - difusión con saltos
  - movimiento de Lévy estable
  - descomposición de Lévy-Itô
modulo: 10
submodulo: '10.7'
orden: 20
nivel: avanzado
prerrequisitos:
  - movimiento-browniano-con-deriva
  - proceso-de-poisson-compuesto
etiquetas:
  - procesos con saltos
  - incrementos independientes
  - colas pesadas
  - finanzas
resumen: >
  Procesos con incrementos independientes y estacionarios que, a diferencia del movimiento browniano, pueden
  saltar. Se descomponen en deriva, parte browniana y saltos, y sus colas pueden ser pesadas.
formula: '\mathbb{E}\big[e^{i u X_t}\big] = e^{t\,\psi(u)}, \qquad \psi(u) = i b u - \tfrac{1}{2}\sigma^2 u^2 + \int \big(e^{iux} - 1 - iux\,\mathbf{1}\{|x| < 1\}\big)\, \nu(dx)'
visualizacion:
  componente: BrownianLab
  parametros:
    modo: levy
    tipo: saltos
    lambda: 5
    salto: -0.2
    trayectorias: 2000
referencias:
  - clave: durrett
  - clave: tsay
publicado: true
---

## Intuición

El movimiento browniano modela bien muchos ruidos, pero no los movimientos bruscos: la caída de un precio tras una mala noticia, la llegada de un gran reclamo a una aseguradora, un sismo que libera energía de golpe. Los procesos de Lévy conservan las dos propiedades que hacen manejable al movimiento browniano, incrementos independientes y estacionarios, y permiten saltos.

El ejemplo más sencillo agrega a un movimiento browniano un proceso de Poisson compuesto: en momentos al azar ocurren saltos de tamaño aleatorio. Con saltos raros y grandes, la distribución del proceso tiene colas más pesadas que la normal, aunque la varianza sea la misma: hay más días tranquilos y más días extremos.

En el otro extremo están los procesos estables, que no tienen parte browniana y saltan a todas las escalas. Son el límite de sumas de variables con varianza infinita, del mismo modo que el movimiento browniano es el límite de sumas con varianza finita, y sus colas decaen como una potencia.

## Definición

:::definicion[Proceso de Lévy]
Un proceso $(X_t)_{t \ge 0}$ es de Lévy si $X_0 = 0$, tiene incrementos independientes y estacionarios, y es continuo en probabilidad: $P(|X_{t+h} - X_t| > \varepsilon) \to 0$ cuando $h \to 0$. Sus trayectorias pueden tomarse continuas por la derecha con límites por la izquierda.
:::

:::teorema[Lévy-Khintchine y Lévy-Itô]
La función característica es $\mathbb{E}[e^{iuX_t}] = e^{t\psi(u)}$ con
$$
\psi(u) = i b u - \tfrac{1}{2}\sigma^2 u^2 + \int_{\mathbb{R}} \big(e^{iux} - 1 - iux\,\mathbf{1}\{|x| < 1\}\big)\, \nu(dx),
$$
determinada por la tripleta $(b, \sigma^2, \nu)$. El proceso se descompone en una deriva $bt$, un movimiento browniano $\sigma W_t$ y una parte de saltos cuya intensidad es la medida de Lévy $\nu$.
:::

:::nota[Qué significa cada símbolo]
- $X_t$: valor del proceso en el tiempo $t$.
- $\psi(u)$: exponente característico.
- $b$: deriva; $\sigma^2$: varianza de la parte browniana.
- $\nu(dx)$: medida de Lévy, la tasa de saltos de tamaño cercano a $x$.
- $u$: argumento real de la función característica; $i$: unidad imaginaria.
- $\mathbf{1}\{|x| < 1\}$: indicadora de saltos pequeños, que se compensan.
- $\varepsilon$, $h$: umbral y desfase de la continuidad en probabilidad.
:::

## Cómo usar la visualización

Se simulan trayectorias de una difusión con saltos (modelo de Merton) o de un movimiento de Lévy estable. En el primer caso los saltos de las trayectorias destacadas se marcan con puntos. A la derecha, el histograma de los valores en el tiempo actual se compara con una normal de la misma media y varianza, o de la misma dispersión central en el caso estable. El panel da la fracción de valores a más de tres desviaciones, que para una normal sería 0.27 %.

Se controlan el tipo de proceso, la tasa y la media de los saltos, y el índice de estabilidad.

Experimentos sugeridos:

- Con 5 saltos por unidad de tiempo de media $-0.2$, verifica que la media en $t = 1$ se acerca a $-1$ y la varianza a 0.29.
- Baja la tasa de saltos a 0.5 y súbeles la media en valor absoluto: el histograma muestra un pico central y una cola lejana.
- Cambia al proceso estable con $\alpha = 1.2$ y observa saltos enormes ocasionales.

## Ejemplo

El rendimiento logarítmico anual de un índice se modela como $X_t = 0.2\, W_t + \sum_{i=1}^{N_t} Y_i$, con $N_t$ de Poisson de tasa 5 por año y saltos $Y_i \sim \mathcal{N}(-0.2, 0.1^2)$: caídas de alrededor del 20 % unas cinco veces al año.

1. Media en un año: $\lambda\, m = 5 \cdot (-0.2) = -1$.
2. Varianza: $\sigma^2 + \lambda(s^2 + m^2) = 0.04 + 5(0.01 + 0.04) = 0.29$.
3. La parte browniana aporta solo $0.04/0.29 = 14\,\%$ de la varianza; el resto viene de los saltos.
4. Probabilidad de ningún salto en un año: $e^{-5} = 0.0067$.
5. El número de saltos es de Poisson con media 5, y la distribución de $X_1$ es una mezcla de normales con colas más pesadas que la normal de varianza 0.29.

:::figura[El ejemplo del índice con 5 caídas anuales de 20 % en promedio: la media en t = 1 se acerca a -1, la varianza a 0.29, y las trayectorias muestran escalones hacia abajo.]{componente="BrownianLab"}
```yaml
modo: levy
tipo: saltos
lambda: 5
salto: -0.2
trayectorias: 2000
```
:::

## Propiedades

- **Infinitamente divisibles.** $X_1$ es la suma de $n$ variables independientes con la ley de $X_{1/n}$, para todo $n$.
- **Momentos.** La media y la varianza son lineales en $t$ cuando existen: $\mathbb{E}[X_t] = t\,\mathbb{E}[X_1]$ y $\operatorname{Var}(X_t) = t\operatorname{Var}(X_1)$.
- **Casos particulares.** El movimiento browniano con deriva ($\nu = 0$), el proceso de Poisson y el de Poisson compuesto ($\sigma = 0$, $\nu$ finita) y los procesos estables.
- **Procesos estables.** Con índice $\alpha \in (0, 2)$, $X_t \overset{d}{=} t^{1/\alpha} X_1$ y $P(|X_1| > x) \sim C x^{-\alpha}$; para $\alpha < 2$ la varianza es infinita.

:::figura[Propiedad de colas pesadas: el movimiento estable con α = 1.3 tiene saltos de todos los tamaños y una fracción de valores extremos muy superior a la de la normal.]{componente="BrownianLab"}
```yaml
modo: levy
tipo: estable
alfa: 1.3
trayectorias: 2000
```
:::

## Errores comunes

- **Juzgar el riesgo solo por la varianza.** Dos procesos con la misma varianza pueden tener colas muy distintas; los saltos raros concentran el riesgo extremo.
- **Aplicar el cálculo de Itô continuo.** Con saltos, el lema de Itô agrega una suma sobre los saltos de $f(X_{t^-} + \Delta X) - f(X_{t^-}) - f'(X_{t^-})\Delta X$.
- **Esperar que la normal aproxime bien un proceso estable.** Con $\alpha < 2$ el teorema central del límite clásico no aplica.

:::figura[Error común: misma varianza, colas distintas. Con pocos saltos grandes, λ = 0.5 y media -0.8, el histograma tiene un pico central y una cola lejana que la normal de igual varianza no reproduce.]{componente="BrownianLab"}
```yaml
modo: levy
tipo: saltos
lambda: 0.5
salto: -0.8
trayectorias: 2000
```
:::

## Conexiones

Generalizan el [[movimiento-browniano-con-deriva]] y el [[proceso-de-poisson-compuesto]], conservando los [[incrementos-independientes-y-estacionarios]]. Los procesos estables son el límite de sumas con colas pesadas, a diferencia del [[movimiento-browniano-como-limite-de-caminatas-aleatorias|límite de caminatas]] con varianza finita, y el tiempo de [[tiempo-de-primer-paso-del-movimiento-browniano|primer paso]] del movimiento browniano es un proceso estable de índice 1/2. Corrigen la principal limitación del [[modelo-de-black-scholes]].

## Formulario

:::formula[Lévy-Khintchine]
$$
\mathbb{E}\big[e^{iuX_t}\big] = e^{t\psi(u)}, \qquad \psi(u) = ibu - \tfrac{1}{2}\sigma^2 u^2 + \int \big(e^{iux} - 1 - iux\,\mathbf{1}\{|x| < 1\}\big)\nu(dx)
$$

- $b$: deriva; $\sigma^2$: varianza browniana; $\nu$: medida de Lévy.
:::

:::formula[Difusión con saltos de Merton]
$$
X_t = \mu t + \sigma W_t + \sum_{i=1}^{N_t} Y_i, \qquad N_t \sim \text{Poisson}(\lambda t), \quad Y_i \sim \mathcal{N}(m, s^2)
$$

- $\lambda$: tasa de saltos; $m$, $s$: media y desviación de cada salto.
:::

:::formula[Momentos de la difusión con saltos]
$$
\mathbb{E}[X_t] = t(\mu + \lambda m), \qquad \operatorname{Var}(X_t) = t\big(\sigma^2 + \lambda(s^2 + m^2)\big)
$$

- $t$: tiempo; los demás símbolos como arriba.
:::

:::formula[Autosimilaridad estable]
$$
X_t \overset{d}{=} t^{1/\alpha} X_1, \qquad P(|X_1| > x) \sim C\, x^{-\alpha}
$$

- $\alpha \in (0, 2]$: índice de estabilidad; $C$: constante.
:::
