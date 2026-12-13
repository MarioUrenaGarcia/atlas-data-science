---
id: modelo-garch
titulo: Modelo GARCH
titulo_en: GARCH model
alias:
  - GARCH(1,1)
  - ARCH generalizado
modulo: 11
submodulo: '11.5'
orden: 5
nivel: avanzado
prerrequisitos:
  - modelo-arch
etiquetas:
  - volatilidad
  - persistencia
  - finanzas
  - pronóstico de varianza
resumen: >
  El GARCH(1,1) actualiza la varianza condicional con el cuadrado de la última innovación y con la varianza anterior. Con
  tres parámetros reproduce volatilidad persistente que un ARCH necesitaría muchos rezagos para describir.
formula: '\sigma_t^2 = \omega + \alpha\,a_{t-1}^2 + \beta\,\sigma_{t-1}^2'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: garch
    omega: 0.05
    alpha: 0.15
    beta: 0.8
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Bollerslev agregó al ARCH un ingrediente: la varianza de ayer. En el **GARCH(1,1)**, la varianza de hoy es una mezcla de tres cosas: un nivel de largo plazo, la sorpresa de ayer al cuadrado y la varianza que ya se esperaba ayer. Es como un promedio exponencial de las sorpresas pasadas: cada día se olvida una fracción de la volatilidad anterior y se incorpora la noticia nueva.

La suma $\alpha + \beta$ mide la persistencia. En rendimientos diarios de acciones suele estar cerca de 0.98: un choque de volatilidad tarda semanas en disiparse. Por eso, con solo tres parámetros, el GARCH(1,1) se volvió el modelo de volatilidad más usado.

## Definición

:::definicion[Modelo GARCH(1,1)]
Con $a_t = \sigma_t z_t$,

$$
\sigma_t^2 = \omega + \alpha\,a_{t-1}^2 + \beta\,\sigma_{t-1}^2,
$$

con $\omega > 0$, $\alpha \ge 0$, $\beta \ge 0$. Si $\alpha + \beta < 1$, la varianza incondicional es $\bar{\sigma}^2 = \omega/(1 - \alpha - \beta)$ y el pronóstico a $h$ pasos es

$$
\mathbb{E}[\sigma_{t+h}^2 \mid \mathcal{F}_t] = \bar{\sigma}^2 + (\alpha + \beta)^{h-1}(\sigma_{t+1}^2 - \bar{\sigma}^2).
$$
:::

:::nota[Qué significa cada símbolo]
- $\omega$: constante; $\alpha$: reacción a la sorpresa; $\beta$: memoria de la varianza.
- $a_{t-1}$: innovación anterior; $\sigma_{t-1}^2$: varianza condicional anterior.
- $\bar{\sigma}^2$: varianza de largo plazo; $h$: horizonte.
- $\alpha + \beta$: persistencia.
:::

## Cómo usar la visualización

Los controles fijan $\omega$, $\alpha$ y $\beta$ de un GARCH(1,1) con rendimientos en porcentaje. Al reproducir, 500 días aparecen por tramos con la banda $\pm 2\sigma_t$; en el último paso se calcula la varianza de mañana y su pronóstico para los próximos 60 días, que regresa a la varianza de largo plazo (línea punteada) a la tasa $\alpha + \beta$. Las lecturas dan la persistencia, la varianza de largo plazo, la vida media de un choque y el pronóstico a 30 días.

Experimentos sugeridos: con $\alpha + \beta = 0.99$, ver rachas largas y un pronóstico que regresa muy despacio; con $\alpha$ alto y $\beta$ bajo, ver una volatilidad nerviosa que olvida rápido.

## Ejemplo

$\omega = 0.02$, $\alpha = 0.08$, $\beta = 0.90$ (rendimientos en porcentaje).

1. Largo plazo: $\bar{\sigma}^2 = 0.02/0.02 = 1$; volatilidad 1 %.
2. Ayer $\sigma_{t-1}^2 = 1.5$ y $a_{t-1} = -3$: $\sigma_t^2 = 0.02 + 0.72 + 1.35 = 2.09$; volatilidad 1.45 %.
3. Pronóstico a 30 días: $1 + 0.98^{29}(2.09 - 1) = 1 + 0.557 \times 1.09 = 1.61$.
4. Vida media del choque: $\log 0.5/\log 0.98 = 34$ días.

:::figura[El GARCH del ejemplo desde σ² = 1.5 y un choque de -3: la varianza de mañana es 2.09, el pronóstico a 30 días 1.61 y la vida media de un choque 34.3 días.]{componente="TimeSeriesDecomposer"}
```yaml
modo: garch
omega: 0.02
alpha: 0.08
beta: 0.9
varianzaPrevia: 1.5
choquePrevio: -3
```
:::

## Propiedades

- **Equivalencia ARMA.** $a_t^2$ sigue un ARMA(1,1) con coeficiente AR $\alpha + \beta$.
- **Representación ARCH infinita.** $\sigma_t^2 = \frac{\omega}{1 - \beta} + \alpha\sum_{j \ge 1}\beta^{j-1}a_{t-j}^2$.
- **IGARCH.** Con $\alpha + \beta = 1$, los choques no se disipan en el pronóstico.

:::figura[Con α + β = 0.99 el pronóstico tarda meses en volver al nivel de largo plazo, cerca del caso integrado.]{componente="TimeSeriesDecomposer"}
```yaml
modo: garch
omega: 0.01
alpha: 0.05
beta: 0.94
```
:::

## Errores comunes

- **Estimar con normal cuando los residuos tienen colas pesadas.** Conviene una $t$ de Student.
- **Interpretar $\alpha + \beta$ cercano a 1 sin revisar cambios estructurales.** Un salto de nivel de la volatilidad imita persistencia.
- **Ignorar la asimetría.** En acciones, las caídas elevan más la volatilidad.

## Conexiones

Generaliza el [[modelo-arch]]; el [[modelo-egarch]] y el [[modelo-gjr-garch]] agregan asimetría y la [[volatilidad-estocastica]] es su alternativa con ruido propio. Su pronóstico alimenta el [[valor-en-riesgo-var]].

## Formulario

:::formula[Varianza condicional]
$$
\sigma_t^2 = \omega + \alpha\,a_{t-1}^2 + \beta\,\sigma_{t-1}^2
$$

- $\omega$, $\alpha$, $\beta$: parámetros no negativos.
:::

:::formula[Pronóstico a h pasos]
$$
\mathbb{E}[\sigma_{t+h}^2 \mid \mathcal{F}_t] = \bar{\sigma}^2 + (\alpha + \beta)^{h-1}(\sigma_{t+1}^2 - \bar{\sigma}^2)
$$

- $\bar{\sigma}^2 = \omega/(1 - \alpha - \beta)$.
:::
