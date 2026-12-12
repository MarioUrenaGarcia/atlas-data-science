---
id: prueba-de-wald
titulo: Prueba de Wald
titulo_en: Wald test
alias:
  - estadístico de Wald
  - prueba z de Wald
modulo: 6
submodulo: '6.4'
orden: 16
nivel: intermedio
prerrequisitos:
  - valor-p
  - propiedades-asintoticas-del-estimador-de-maxima-verosimilitud
etiquetas:
  - inferencia
  - pruebas asintóticas
  - verosimilitud
  - error estándar
resumen: >
  Compara el estimador de máxima verosimilitud con el valor de la nula en unidades de su error estándar
  estimado. Es la prueba que acompaña a casi todas las tablas de coeficientes de los programas estadísticos.
formula: 'W = \frac{(\hat{\theta} - \theta_0)^2}{\widehat{\operatorname{Var}}(\hat{\theta})} = \Big(\frac{\hat{\theta} - \theta_0}{\operatorname{ee}(\hat{\theta})}\Big)^2 \;\dot\sim\; \chi^2_1'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: trinidad
    n: 30
    exitos: 3
referencias:
  - clave: wasserman
  - clave: casella-berger
    capitulo: '10'
  - clave: agresti
publicado: true
---

## Intuición

El estimador de máxima verosimilitud es aproximadamente normal, centrado en el valor verdadero, con un error estándar que se puede estimar con la curvatura de la log-verosimilitud. La **prueba de Wald** usa directamente ese hecho: si el estimador está a más de unos dos errores estándar del valor de la nula, los datos la contradicen.

Su ventaja es la comodidad: solo requiere ajustar el modelo sin restricciones, y de ahí salen los "valores z" de las tablas de coeficientes. Su debilidad es que evalúa la curvatura en el estimador, no en la nula, y que depende de cómo se parametrice el modelo. Cerca de la frontera del espacio de parámetros, como una proporción cercana a 0, puede comportarse mal.

## Definición

:::definicion[Prueba de Wald]
Para $H_0: \theta = \theta_0$, con estimador $\hat{\theta}$ e información observada $J(\hat{\theta})$,
$$
W = (\hat{\theta} - \theta_0)^2\,J(\hat{\theta}),\qquad Z_W = \frac{\hat{\theta} - \theta_0}{\operatorname{ee}(\hat{\theta})},\quad \operatorname{ee}(\hat{\theta}) = J(\hat{\theta})^{-1/2}.
$$
Bajo $H_0$, $W \;\dot\sim\; \chi^2_1$ y $Z_W \;\dot\sim\; \mathcal{N}(0, 1)$. Con varios parámetros, $W = (\hat{\boldsymbol{\theta}} - \boldsymbol{\theta}_0)^\top \mathbf{J}(\hat{\boldsymbol{\theta}})(\hat{\boldsymbol{\theta}} - \boldsymbol{\theta}_0) \;\dot\sim\; \chi^2_r$.
:::

Para una proporción: $W = (\hat{p} - p_0)^2/(\hat{p}(1 - \hat{p})/n)$.

:::nota[Qué significa cada símbolo]
- $\hat{\theta}$: estimador de máxima verosimilitud; $\theta_0$: valor bajo $H_0$.
- $J(\hat{\theta})$: información observada; $\operatorname{ee}$: error estándar.
- $W$: estadístico de Wald; $Z_W$: su raíz con signo; $r$: restricciones.
- $\hat{p}$: proporción muestral; $p_0$: valor bajo $H_0$; $n$: ensayos.
:::

## Cómo usar la visualización

Proporción con 3 éxitos en 30 ensayos ($\hat{p} = 0.1$). La barra horizontal naranja es la distancia de Wald, medida con la curvatura en $\hat{p}$. Cerca de la frontera la curva es asimétrica y Wald se separa de las otras dos pruebas.

Experimentos sugeridos:

1. Para $p_0$ por encima de $\hat{p}$, Wald da estadísticos mayores que la razón de verosimilitudes.
2. Para $p_0$ por debajo, la relación se invierte.
3. Subir a 200 ensayos con 20 éxitos: la curva es casi una parábola y las tres pruebas coinciden.

## Ejemplo

De 20 semillas sembradas germinan 6; $H_0: p = 0.5$.

1. $\hat{p} = 0.3$; $\operatorname{ee}(\hat{p}) = \sqrt{0.3 \times 0.7/20} = 0.1025$.
2. $Z_W = (0.3 - 0.5)/0.1025 = -1.95$; $W = 3.81$.
3. $p = 0.051$: en el límite del 5 %.
4. La razón de verosimilitudes da $p = 0.070$ y la score $p = 0.074$.

:::figura[Las 6 semillas germinadas de 20 del ejemplo: en p = 0.5 Wald es la más extrema de las tres pruebas.]{componente="HypothesisTestViz"}
```yaml
modo: trinidad
n: 20
exitos: 6
```
:::

## Propiedades

- **Solo requiere el modelo completo** ajustado.
- **Asintóticamente equivalente** a la razón de verosimilitudes y a la score.
- **No invariante:** probar $p = 0.5$ o $\log(p/(1-p)) = 0$ da valores distintos.
- **Intervalo asociado:** $\hat{\theta} \pm z_{1-\alpha/2}\operatorname{ee}(\hat{\theta})$, el intervalo de Wald.

:::figura[200 ensayos con 20 éxitos: la log-verosimilitud es casi cuadrática y las tres pruebas dan lo mismo.]{componente="HypothesisTestViz"}
```yaml
modo: trinidad
n: 200
exitos: 20
```
:::

## Errores comunes

- **Usarla con proporciones extremas y pocos datos.** El error estándar estimado es poco fiable y puede ser cero.
- **Confiar en Wald con separación completa en regresión logística.** El estimador diverge y el error estándar también.
- **Ignorar la parametrización.** La prueba en otra escala puede dar otra conclusión.

:::figura[Wald para una proporción de 0.08 con 15 ensayos: su cobertura asociada es muy deficiente.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: wald
n: 15
p: 0.08
```
:::

## Conexiones

Se basa en las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]] y la [[informacion-observada]]. Compite con la [[prueba-de-razon-de-verosimilitud]] y la [[prueba-score]], todas con límite dado por el [[teorema-de-wilks]]. Invertida da el intervalo de Wald de los [[intervalos-basados-en-verosimilitud]].

## Formulario

:::formula[Estadístico de Wald]
$$
W = (\hat{\theta} - \theta_0)^2\,J(\hat{\theta})
$$

- $W$: estadístico, comparado con $\chi^2_1$; $\hat{\theta}$: estimador de máxima verosimilitud; $\theta_0$: valor bajo $H_0$; $J(\hat{\theta})$: información observada en el estimador.
:::

:::formula[Versión z]
$$
Z_W = \frac{\hat{\theta} - \theta_0}{\operatorname{ee}(\hat{\theta})}
$$

- $Z_W$: estadístico; $\hat{\theta}$: estimador; $\theta_0$: valor nulo; $\operatorname{ee}(\hat{\theta})$: error estándar estimado.
:::

:::formula[Proporción]
$$
W = \frac{(\hat{p} - p_0)^2}{\hat{p}(1 - \hat{p})/n}
$$

- $W$: estadístico; $\hat{p}$: proporción muestral; $p_0$: valor nulo; $n$: ensayos.
:::
