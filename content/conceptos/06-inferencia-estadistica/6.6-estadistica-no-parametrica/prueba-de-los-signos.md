---
id: prueba-de-los-signos
titulo: Prueba de los signos
titulo_en: Sign test
alias:
  - prueba del signo
  - prueba binomial de la mediana
modulo: 6
submodulo: '6.6'
orden: 2
nivel: intermedio
prerrequisitos:
  - estadistica-no-parametrica
  - prueba-t-pareada
etiquetas:
  - inferencia
  - no paramétrica
  - mediana
  - datos pareados
  - binomial
resumen: >
  Prueba sobre la mediana que solo cuenta cuántas observaciones caen por encima del valor hipotético;
  bajo la nula ese conteo es binomial con probabilidad 1/2, sin importar la forma de los datos.
formula: 'S = \#\{i : X_i > \theta_0\} \sim \text{Bin}(n, 1/2) \text{ bajo } H_0'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: pareadas
    prueba: signos
    n: 12
    efecto: -0.6
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Un tratamiento para la presión arterial se prueba en 12 pacientes y se anota, para cada uno, el cambio "después menos antes". Si el tratamiento no hace nada, cada cambio es tan probable que sea positivo como negativo: es como lanzar 12 monedas. Si casi todos los cambios son negativos, eso es tan improbable como sacar casi puros soles, y se concluye que la presión baja.

La prueba de los signos usa solo esa información: de qué lado del cero cae cada cambio. No le importa si el cambio fue de 1 o de 40 mmHg. Por eso no necesita que los cambios sean normales ni simétricos; basta con que sean independientes y que, bajo la nula, la mitad de la probabilidad quede de cada lado. El mismo razonamiento sirve para una sola muestra, contando cuántos datos superan un valor hipotético de la mediana.

## Definición

:::definicion[Prueba de los signos]
Sean $X_1, \dots, X_n$ independientes con distribución continua y mediana $\theta$. Para $H_0: \theta = \theta_0$ se descartan las observaciones iguales a $\theta_0$, se cuenta el número $n$ de las restantes y se calcula
$$
S = \#\{i : X_i > \theta_0\}.
$$
Bajo $H_0$, $S \sim \text{Bin}(n, 1/2)$. El valor p bilateral es
$$
p = 2 \min\{P(S \le s),\ P(S \ge s)\}
$$
con $s$ el valor observado. Para datos pareados $(Y_i, Z_i)$ se aplica a las diferencias $D_i = Z_i - Y_i$ con $\theta_0 = 0$.
:::

:::nota[Qué significa cada símbolo]
- $X_i$: observación $i$; $\theta$: mediana poblacional; $\theta_0$: valor de la mediana bajo la hipótesis nula.
- $n$: número de observaciones distintas de $\theta_0$; $S$: número de observaciones por encima de $\theta_0$; $s$: su valor observado.
- $\text{Bin}(n, 1/2)$: binomial con $n$ ensayos y probabilidad 1/2; $p$: valor p.
- $D_i$: diferencia del par $i$, con $Y_i$ la medición antes y $Z_i$ la medición después.
:::

## Cómo usar la visualización

Cada punto es el cambio de presión de un paciente, en mmHg; aparece en rosa si la presión subió y en azul si bajó. La prueba solo cuenta los puntos de cada lado de la línea del cero. Abajo está la ley binomial del número de cambios positivos si el tratamiento no tuviera efecto; las barras rojas son los valores al menos tan extremos como el observado.

Experimentos sugeridos:

1. Mover el cambio mediano real a 0 y repetir con varias semillas: el número de positivos queda cerca de la mitad y el valor p suele ser grande.
2. Elegir la forma Cauchy: el valor p de los signos no se altera por cambios enormes, el de la t pareada sí.
3. Comparar ambos valores p con datos normales: la t pareada, que usa los tamaños, suele dar un valor p menor.

## Ejemplo

Un laboratorio prueba una dieta en 10 personas y mide el cambio de colesterol LDL (mg/dL): $-12, -8, -15, +3, -6, -20, -4, 0, -9, -11$.

1. Se descarta el 0; quedan $n = 9$ cambios.
2. Positivos: solo uno, así que $s = 1$.
3. Bajo $H_0$, $P(S \le 1) = \frac{1 + 9}{2^9} = \frac{10}{512} = 0.0195$.
4. Valor p bilateral: $2 \times 0.0195 = 0.039$. Con $\alpha = 0.05$ se rechaza que la mediana del cambio sea 0.

:::figura[Doce pacientes con un efecto moderado: 9 de los 12 cambios son negativos; con solo 3 positivos el valor p es 0.146, todavía lejos de 0.05.]{componente="RankTestLab"}
```yaml
modo: pareadas
prueba: signos
n: 12
efecto: -0.8
semilla: 21
```
:::

## Propiedades

- **Exacta y libre de distribución:** solo requiere independencia y que $P(X_i > \theta_0) = 1/2$ bajo la nula.
- **Robusta:** un valor extremo cuenta igual que uno moderado.
- **Poca potencia con datos normales:** su eficiencia asintótica frente a la t es $2/\pi \approx 0.64$, porque descarta el tamaño de las diferencias.
- **Intervalo para la mediana:** invertir la prueba da un intervalo formado por dos estadísticos de orden, $[X_{(k)}, X_{(n-k+1)}]$.
- **Aproximación normal:** para $n$ grande, $Z = (S - n/2)/(\sqrt{n}/2)$ es aproximadamente normal estándar.

:::figura[Cambios con colas pesadas (Cauchy): unos pocos cambios enormes inflan la varianza de la t pareada (valor p 0.076), pero no alteran el conteo de signos (valor p 0.035).]{componente="RankTestLab"}
```yaml
modo: pareadas
prueba: signos
n: 15
efecto: -0.8
forma: cauchy
```
:::

## Errores comunes

- **Contar los ceros como positivos o negativos.** Se descartan, y $n$ se reduce.
- **Interpretarla como prueba de la media.** Contrasta la mediana; con distribuciones asimétricas media y mediana difieren.
- **Esperar la misma potencia que la t.** Con datos normales necesita alrededor de 1.57 veces más observaciones para la misma potencia.

:::figura[Sin efecto real: los cambios positivos y negativos se reparten y el conteo cae en el centro de la binomial.]{componente="RankTestLab"}
```yaml
modo: pareadas
prueba: signos
n: 12
efecto: 0
```
:::

## Conexiones

La [[prueba-de-rangos-con-signo-de-wilcoxon]] agrega el tamaño de las diferencias y recupera potencia. Es la versión no paramétrica de la [[prueba-t-pareada]] y se basa en la [[distribucion-binomial]].

## Formulario

:::formula[Estadístico de los signos]
$$
S = \#\{i : X_i > \theta_0\} \sim \text{Bin}(n, 1/2) \text{ bajo } H_0
$$

- $S$: número de observaciones por encima de $\theta_0$; $X_i$: observación $i$; $\theta_0$: mediana bajo la nula.
- $n$: observaciones distintas de $\theta_0$; $\text{Bin}(n, 1/2)$: binomial con $n$ ensayos y probabilidad 1/2.
:::

:::formula[Valor p bilateral]
$$
p = 2 \min\{P(S \le s),\ P(S \ge s)\},\qquad P(S \le s) = \sum_{k=0}^{s} \binom{n}{k} 2^{-n}
$$

- $s$: valor observado de $S$; $k$: índice de la suma; $\binom{n}{k}$: coeficiente binomial.
:::

:::formula[Aproximación normal]
$$
Z = \frac{S - n/2}{\sqrt{n}/2} \approx \mathcal{N}(0, 1)
$$

- $Z$: estadístico estandarizado; $n/2$: media de $S$ bajo la nula; $\sqrt{n}/2$: su desviación estándar.
:::

:::formula[Eficiencia frente a la t con datos normales]
$$
\text{ERA} = \frac{2}{\pi} \approx 0.64
$$

- $\text{ERA}$: eficiencia relativa asintótica; $\pi$: la constante 3.14159...
:::
