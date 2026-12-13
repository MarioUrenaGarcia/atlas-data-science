---
id: correccion-de-sidak
titulo: Corrección de Šidák
titulo_en: Šidák correction
alias:
  - corrección de Sidak
  - ajuste de Šidák
  - Dunn-Šidák
modulo: 6
submodulo: '6.5'
orden: 5
nivel: intermedio
prerrequisitos:
  - tasa-de-error-por-familia
  - independencia-de-eventos
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FWER
  - independencia
resumen: >
  Prueba cada hipótesis al nivel 1 - (1 - alfa)^(1/m), el umbral que hace la FWER exactamente igual a alfa
  cuando las pruebas son independientes. Es apenas menos estricta que Bonferroni.
formula: '\alpha_{\text{Š}} = 1 - (1 - \alpha)^{1/m}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: cuadricula
    pruebas: 10
    nulas: 1
    procedimiento: sidak
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Si las pruebas son independientes, la probabilidad de que ninguna de $m$ nulas verdaderas sea rechazada es el producto de las probabilidades individuales, $(1 - \alpha_1)^m$. Para que esa probabilidad sea exactamente $1 - \alpha$, cada prueba debe usar $\alpha_1 = 1 - (1 - \alpha)^{1/m}$. Es la versión exacta de la idea de Bonferroni, que reemplaza el producto por una suma.

En la práctica la diferencia es pequeña: con 10 pruebas al 5 %, Šidák usa 0.005116 y Bonferroni 0.005. La ganancia de potencia es mínima, y a cambio Šidák requiere independencia o al menos dependencia positiva entre las pruebas.

## Definición

:::definicion[Corrección de Šidák]
Se rechaza $H_{0,i}$ si
$$
p_i \le \alpha_{\text{Š}} = 1 - (1 - \alpha)^{1/m},
$$
o, de forma equivalente, si el valor p ajustado $\tilde{p}_i = 1 - (1 - p_i)^m$ es a lo más $\alpha$.
:::

:::teorema[FWER exacta bajo independencia]
Si las $m_0$ nulas verdaderas se prueban de forma independiente con valores p uniformes,
$$
\text{FWER} = 1 - (1 - \alpha_{\text{Š}})^{m_0} = 1 - (1 - \alpha)^{m_0/m} \le \alpha,
$$
con igualdad cuando $m_0 = m$.
:::

:::nota[Qué significa cada símbolo]
- $\alpha_{\text{Š}}$: nivel de cada prueba según Šidák; $\alpha$: FWER deseada; $m$: número de pruebas.
- $p_i$: valor p de la prueba $i$; $\tilde{p}_i$: valor p ajustado.
- $m_0$: número de nulas verdaderas; $\text{FWER}$: probabilidad de algún falso positivo.
:::

## Cómo usar la visualización

Cada paso simula una familia de 10 pruebas independientes sin efectos reales, analizada con el umbral de Šidák. La cuadrícula muestra la última familia y la gráfica acumula la FWER estimada. Las lecturas muestran también la que tendrían las pruebas sin corrección.

Experimentos sugeridos:

1. Reproducir: la FWER estimada ronda 0.05.
2. Cambiar a Bonferroni: la FWER apenas baja, porque los dos umbrales casi coinciden.
3. Cambiar a "Sin corrección": la FWER sube a cerca de $1 - 0.95^{10} = 0.40$.

## Ejemplo

Una estación meteorológica revisa 10 sensores independientes para detectar descalibraciones; al 5 % por familia.

1. Umbral de Šidák: $1 - 0.95^{1/10} = 0.005116$.
2. Umbral de Bonferroni: $0.05/10 = 0.005$.
3. Un sensor con $p = 0.0051$ se rechaza con Šidák y no con Bonferroni; es un caso de frontera.
4. Valor p ajustado de un sensor con $p = 0.004$: $1 - 0.996^{10} = 0.0393$, frente a $0.04$ con Bonferroni.

:::figura[Diez sensores con dos descalibrados: con Šidák la FWER queda bajo 0.05 y los efectos grandes se detectan.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 10
nulas: 0.8
efecto: 4
procedimiento: sidak
```
:::

## Propiedades

- **Siempre algo mayor que Bonferroni:** $1 - (1 - \alpha)^{1/m} \ge \alpha/m$, con diferencia muy pequeña para $\alpha$ chico.
- **Exacta bajo independencia** cuando todas las nulas son verdaderas.
- **Válida con dependencia positiva** entre estadísticos normales bilaterales, por la desigualdad de Šidák.
- **Tiene versión secuencial:** el procedimiento de Holm-Šidák usa $1 - (1 - \alpha)^{1/(m - i + 1)}$ en cada paso.

:::figura[Cincuenta pruebas sin efectos: con Šidák la FWER sigue cerca de 0.05, mientras que sin corrección sería 0.92.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 50
nulas: 1
procedimiento: sidak
```
:::

## Errores comunes

- **Usarla con dependencia negativa.** Fuera de la independencia o la dependencia positiva, la FWER puede superar $\alpha$; Bonferroni no tiene ese problema.
- **Esperar una gran ganancia sobre Bonferroni.** La diferencia de umbrales es del orden de $\alpha^2$.
- **Confundirla con el procedimiento de Holm.** Šidák usa un umbral único; Holm cambia el umbral con el rango.

:::figura[Veinte pruebas con la mitad de efectos reales: Šidák y Bonferroni dan prácticamente la misma potencia.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 20
nulas: 0.5
efecto: 3
procedimiento: sidak
```
:::

## Conexiones

Es la versión exacta de la [[correccion-de-bonferroni]] cuando hay [[independencia-de-eventos]]. Controla la [[tasa-de-error-por-familia]] y tiene una versión secuencial análoga al [[procedimiento-de-holm]].

## Formulario

:::formula[Umbral de Šidák]
$$
\alpha_{\text{Š}} = 1 - (1 - \alpha)^{1/m}
$$

- $\alpha_{\text{Š}}$: nivel de cada prueba; $\alpha$: FWER deseada; $m$: número de pruebas.
:::

:::formula[Valor p ajustado]
$$
\tilde{p}_i = 1 - (1 - p_i)^m
$$

- $\tilde{p}_i$: valor p ajustado; $p_i$: valor p original; $m$: número de pruebas.
:::

:::formula[FWER bajo independencia]
$$
\text{FWER} = 1 - (1 - \alpha)^{m_0/m}
$$

- $\text{FWER}$: probabilidad de algún falso positivo; $m_0$: número de nulas verdaderas; $m$: número de pruebas; $\alpha$: nivel buscado.
:::
