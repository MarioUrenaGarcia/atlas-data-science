---
id: valor-p
titulo: Valor p
titulo_en: P-value
alias:
  - p-valor
  - nivel de significancia observado
  - valor de probabilidad
modulo: 6
submodulo: '6.4'
orden: 8
nivel: basico
prerrequisitos:
  - nivel-de-significancia
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - valor p
  - evidencia
resumen: >
  Es la probabilidad, calculada suponiendo que la hipótesis nula es cierta, de obtener un estadístico al menos
  tan extremo como el observado. Valores pequeños indican datos poco compatibles con la nula.
formula: 'p = P_{H_0}\big(T \ge t_{\text{obs}}\big)\quad \text{(cola derecha)},\qquad p = P_{H_0}\big(|T| \ge |t_{\text{obs}}|\big)\quad \text{(dos colas)}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: valor-p
    efecto: 0
    n: 25
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
  - clave: degroot
publicado: true
---

## Intuición

En lugar de responder solo "rechazo" o "no rechazo", el **valor p** mide cuán sorprendentes serían los datos si la hipótesis nula fuera cierta. Si unos envases de yogur contuvieran en promedio 500 ml, obtener en 25 envases una media de 497.8 ml o algo más alejado ocurriría en el 6.7 % de las muestras: el valor p es 0.067. Un valor p de 0.001 indicaría que algo así casi nunca pasaría bajo la nula.

El valor p permite que cada lector aplique su propio nivel: se rechaza al nivel $\alpha$ exactamente cuando $p < \alpha$. Pero no mide la probabilidad de que la nula sea cierta ni el tamaño del efecto; solo la compatibilidad de los datos con la nula.

## Definición

:::definicion[Valor p]
Para un estadístico $T$ en el que valores grandes son evidencia contra $H_0$ y un valor observado $t_{\text{obs}}$,
$$
p = \sup_{\theta \in \Theta_0} P_\theta\big(T \ge t_{\text{obs}}\big).
$$
En pruebas bilaterales con distribución nula simétrica, $p = P_{H_0}(|T| \ge |t_{\text{obs}}|)$.
:::

Si $H_0$ es simple y $T$ es continuo, el valor p tiene distribución **uniforme** en $(0, 1)$ cuando $H_0$ es cierta: por eso $P(p < \alpha) = \alpha$.

:::nota[Qué significa cada símbolo]
- $p$: valor p; $T$: estadístico de prueba; $t_{\text{obs}}$: su valor con los datos.
- $H_0$: hipótesis nula; $\Theta_0$: sus valores del parámetro; $\sup$: supremo.
:::

## Cómo usar la visualización

A la izquierda, la densidad del estadístico bajo $H_0$ con el área del valor p del último estudio sombreada. A la derecha, el histograma de los valores p de todos los estudios simulados; la línea punteada es la altura que tendría cada barra si $H_0$ fuera cierta.

Experimentos sugeridos:

1. Con efecto 0, el histograma es plano: bajo la nula todos los valores p son igualmente probables y 5 % caen bajo 0.05.
2. Subir el efecto a 0.3: los valores p se acumulan cerca de 0.
3. Con efecto 0.3, comparar la proporción de $p < 0.05$ con $n = 10$ y con $n = 100$.

## Ejemplo

Envases con $\sigma = 6$ ml: $z = -1.83$ con $n = 25$.

1. Bilateral: $p = 2\,\Phi(-1.83) = 0.067$.
2. Cola izquierda ($H_1: \mu < 500$): $p = \Phi(-1.83) = 0.034$.
3. Al nivel 0.05: no se rechaza con la bilateral; se rechaza con la de cola izquierda, si esa alternativa se fijó de antemano.
4. Lectura: si el promedio real fuera 500 ml, una media tan alejada aparecería en el 6.7 % de las muestras de 25 envases.

:::figura[Valores p con efecto real de 0.35 y n = 25, como podría ocurrir con los envases: alrededor del 41 % queda bajo 0.05 y el resto se reparte hasta 1.]{componente="HypothesisTestViz"}
```yaml
modo: valor-p
efecto: 0.35
n: 25
```
:::

## Propiedades

- **Uniformidad bajo $H_0$** para estadísticos continuos y nula simple.
- **Decisión:** rechazar al nivel $\alpha$ si y solo si $p < \alpha$.
- **Depende de $n$:** con muchos datos, efectos mínimos dan valores p diminutos.
- **No es aditivo ni comparable entre estudios** sin considerar sus tamaños de muestra.

:::figura[Efecto 0.2 con 200 datos: los valores p se concentran en 0, aunque el efecto sea modesto.]{componente="HypothesisTestViz"}
```yaml
modo: valor-p
efecto: 0.2
n: 200
```
:::

## Errores comunes

- **Leerlo como la probabilidad de que $H_0$ sea cierta.** Es una probabilidad sobre los datos suponiendo $H_0$.
- **Tomar $p > 0.05$ como prueba de que no hay efecto.** Puede deberse a poca potencia.
- **Interpretar un valor p pequeño como efecto grande.** Mide compatibilidad, no magnitud.

:::figura[Prueba de cola derecha con efecto 0: los valores p siguen siendo uniformes.]{componente="HypothesisTestViz"}
```yaml
modo: valor-p
efecto: 0
n: 25
colas: mayor
```
:::

## Conexiones

El valor p se calcula con el [[estadistico-de-prueba]] y se compara con el [[nivel-de-significancia]]. Sus lecturas erróneas se reúnen en [[malinterpretaciones-del-valor-p]], y su abuso en el [[p-hacking]]. Equivale a la [[dualidad-entre-pruebas-e-intervalos]] al nivel correspondiente.

## Formulario

:::formula[Valor p de cola derecha]
$$
p = P_{H_0}(T \ge t_{\text{obs}})
$$

- $p$: valor p; $P_{H_0}$: probabilidad bajo la nula; $T$: estadístico; $t_{\text{obs}}$: valor observado.
:::

:::formula[Valor p bilateral de la prueba z]
$$
p = 2\big(1 - \Phi(|z_{\text{obs}}|)\big)
$$

- $p$: valor p; $\Phi$: normal estándar; $z_{\text{obs}}$: estadístico observado.
:::

:::formula[Uniformidad bajo la nula]
$$
P_{H_0}(p \le u) = u,\quad 0 \le u \le 1
$$

- $p$: valor p visto como variable aleatoria; $u$: cualquier número entre 0 y 1; $P_{H_0}$: probabilidad bajo la nula. Vale para estadísticos continuos con nula simple.
:::
