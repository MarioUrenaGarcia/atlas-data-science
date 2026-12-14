---
id: hechos-estilizados-de-series-financieras
titulo: Hechos estilizados de series financieras
titulo_en: Stylized facts of financial returns
alias:
  - regularidades empíricas de los rendimientos
  - agrupamiento de volatilidad
  - colas pesadas
modulo: 11
submodulo: '11.5'
orden: 2
nivel: avanzado
prerrequisitos:
  - rendimientos-simples-y-logaritmicos
  - curtosis
etiquetas:
  - finanzas
  - colas pesadas
  - volatilidad
  - regularidades empíricas
resumen: >
  Los rendimientos financieros comparten regularidades: casi no están autocorrelacionados, pero sus valores absolutos sí;
  tienen colas más pesadas que la normal, la volatilidad se agrupa en rachas y las caídas la elevan más que las subidas.
formula: '\operatorname{Corr}(r_t, r_{t-h}) \approx 0,\qquad \operatorname{Corr}(|r_t|, |r_{t-h}|) > 0'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: hechos-estilizados
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Si se mira la gráfica de los rendimientos diarios de casi cualquier índice bursátil, aparecen los mismos rasgos. Hay periodos tranquilos con movimientos pequeños y periodos agitados, como una crisis, en que los movimientos grandes se suceden durante semanas: la volatilidad se agrupa. Hay días extremos, caídas del 7 % o 10 %, que con una distribución normal ocurrirían una vez en miles de años y en los datos aparecen cada pocos años. Y sin embargo, el rendimiento de ayer casi no dice nada sobre el signo del de hoy.

Estos rasgos se llaman **hechos estilizados** porque se repiten en acciones, divisas, materias primas y bonos, en distintos países y épocas. Son la razón de ser de los modelos de volatilidad: un modelo ARMA con ruido normal no puede reproducirlos, porque su varianza condicional es constante y sus colas son delgadas.

## Definición

:::definicion[Hechos estilizados]
Para rendimientos logarítmicos $r_t$ de activos financieros, se observa con regularidad:
1. **Ausencia de autocorrelación lineal:** $\operatorname{Corr}(r_t, r_{t-h}) \approx 0$ para $h \ge 1$, salvo a frecuencias muy altas.
2. **Colas pesadas:** curtosis mucho mayor que 3.
3. **Agrupamiento de volatilidad:** $\operatorname{Corr}(|r_t|, |r_{t-h}|) > 0$ y decae despacio.
4. **Efecto apalancamiento:** los rendimientos negativos se asocian con aumentos mayores de la volatilidad futura que los positivos.
5. **Normalidad agregada:** la distribución se acerca a la normal al agregar en horizontes largos.
:::

:::nota[Qué significa cada símbolo]
- $r_t$: rendimiento logarítmico en $t$; $|r_t|$: su valor absoluto, una medida de la magnitud del movimiento.
- $h$: rezago.
- Curtosis: $\mathbb{E}[(r_t - \mu)^4]/\sigma^4$, igual a 3 para la normal.
:::

## Cómo usar la visualización

Se simulan 2500 rendimientos diarios con volatilidad agrupada (GARCH) o, con el interruptor apagado, ruido normal independiente. La barra de pasos recorre los hechos uno a uno: la serie, la ACF de los rendimientos, la ACF de sus valores absolutos y el histograma con la normal de igual varianza. Las lecturas dan las autocorrelaciones en el rezago 1, la curtosis y cuántos días quedan más allá de 4 desviaciones estándar, frente a los que predice la normal.

Experimentos sugeridos: comparar la ACF de $|r_t|$ con la del ruido normal; contar los días extremos en cada caso; cambiar la semilla y ver que la ACF de $r_t$ siempre queda dentro de la banda mientras la de $|r_t|$ no.

## Ejemplo

En 2500 rendimientos diarios con desviación estándar de 1.354 %:

1. Una normal predice $2500 \times 0.0000634 = 0.16$ días con $|r_t| > 4\sigma = 5.42\,\%$; es decir, casi ninguno.
2. En los datos aparecen 12 días así.
3. La curtosis muestral es 5.74, lejos de 3.
4. La autocorrelación en el rezago 1 es 0.021 para $r_t$ y 0.249 para $|r_t|$.

:::figura[Los rendimientos del ejemplo: desviación 1.354 %, 12 días más allá de 4 desviaciones frente a 0.16 esperados, curtosis 5.74 y autocorrelación en el rezago 1 de 0.021 para rₜ y 0.249 para |rₜ|.]{componente="TimeSeriesDecomposer"}
```yaml
modo: hechos-estilizados
semilla: 1
```
:::

## Propiedades

- **No independencia sin correlación.** Que $r_t$ no esté autocorrelacionado no implica independencia: sus magnitudes sí lo están.
- **Persistencia.** La ACF de $|r_t|$ decae muy despacio, a veces con apariencia de memoria larga.
- **Asimetría.** En índices accionarios, la distribución suele tener cola izquierda más pesada.

## Errores comunes

- **Concluir independencia por la ACF de $r_t$.** Hay que mirar también la de $|r_t|$ o $r_t^2$.
- **Medir riesgo con la normal.** Subestima mucho la probabilidad de pérdidas extremas.
- **Usar la varianza de todo el periodo como varianza actual.** La varianza cambia con el tiempo.

:::figura[Ruido normal independiente con la misma escala: ningún día más allá de 4 desviaciones, curtosis 2.86 y valores absolutos sin autocorrelación.]{componente="TimeSeriesDecomposer"}
```yaml
modo: hechos-estilizados
garch: false
semilla: 1
```
:::

## Conexiones

Describen los [[rendimientos-simples-y-logaritmicos]] con la [[curtosis]] y la [[funcion-de-autocorrelacion]]. Motivan la [[heterocedasticidad-condicional]], los modelos [[modelo-garch|GARCH]] y [[modelo-egarch|EGARCH]] y las medidas de riesgo como el [[valor-en-riesgo-var]].

## Formulario

:::formula[Ausencia de autocorrelación lineal]
$$
\operatorname{Corr}(r_t, r_{t-h}) \approx 0
$$

- $r_t$: rendimiento; $h \ge 1$: rezago.
:::

:::formula[Dependencia en magnitudes]
$$
\operatorname{Corr}(|r_t|, |r_{t-h}|) > 0
$$

- $|r_t|$: magnitud del rendimiento.
:::

:::formula[Curtosis]
$$
\kappa = \frac{\mathbb{E}[(r_t - \mu)^4]}{\sigma^4}
$$

- $\mu$, $\sigma$: media y desviación estándar; $\kappa = 3$ en la normal.
:::
