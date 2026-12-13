---
id: analisis-de-potencia-y-tamano-de-muestra
titulo: Análisis de potencia y tamaño de muestra
titulo_en: Power analysis and sample size
alias:
  - cálculo del tamaño de muestra
  - planeación de la potencia
modulo: 6
submodulo: '6.4'
orden: 38
nivel: intermedio
prerrequisitos:
  - curva-de-potencia
  - tamano-del-efecto
etiquetas:
  - inferencia
  - potencia
  - diseño de estudios
  - tamaño de muestra
resumen: >
  Antes de un estudio, se elige el tamaño de muestra que da una potencia deseada para detectar el menor efecto
  que importa. Relaciona cuatro cantidades: efecto, tamaño de muestra, nivel y potencia; fijadas tres, se obtiene la cuarta.
formula: 'n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2}\quad \text{por grupo (dos muestras)}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: curva-potencia
    n: 20
referencias:
  - clave: montgomery-doe
  - clave: kohavi
  - clave: lohr
publicado: true
---

## Intuición

Un estudio demasiado pequeño desperdicia recursos: aunque el efecto exista, lo más probable es que no se detecte. Uno demasiado grande también, y puede exponer a más personas de las necesarias a un tratamiento experimental. El **análisis de potencia** busca el punto justo: cuántos datos hacen falta para tener, por ejemplo, 80 % de probabilidad de detectar el efecto más pequeño que tendría importancia práctica.

Las cuatro piezas están amarradas: tamaño del efecto, tamaño de muestra, nivel de significancia y potencia. Como la precisión crece con la raíz de $n$, reducir el efecto a la mitad obliga a cuadruplicar la muestra. La parte difícil no es la fórmula sino elegir el efecto: debe ser el mínimo relevante, no el que se espera ver ni el de un estudio piloto pequeño, que suele estar inflado.

## Definición

:::definicion[Tamaño de muestra para comparar dos medias]
Para una prueba bilateral de nivel $\alpha$ con potencia $1 - \beta$ frente a un efecto estandarizado $d$, la aproximación normal da, por grupo,
$$
n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2}.
$$
El cálculo exacto usa la distribución $t$ no central y da valores ligeramente mayores.
:::

Para una sola media, $n \approx (z_{1-\alpha/2} + z_{1-\beta})^2/d^2$; para proporciones se usa el efecto en la escala de las proporciones con sus varianzas.

:::nota[Qué significa cada símbolo]
- $n$: tamaño de muestra por grupo; $d$: efecto estandarizado mínimo relevante.
- $z_{1-\alpha/2}$: valor crítico; $z_{1-\beta}$: cuantil de la potencia deseada (0.842 para 80 %).
- $\alpha$: nivel; $1 - \beta$: potencia.
:::

## Cómo usar la visualización

Curvas de potencia para $n = 20$, 40 y 80 en una prueba $z$ bilateral de una sola muestra. Las lecturas muestran el $n$ necesario para 80 % de potencia en cada efecto que recorre el punto. Es la mitad del tamaño por grupo que pide la comparación de dos medias del ejemplo: con $d = 0.5$ la vista da 32 y el ejemplo, 64 por grupo.

Experimentos sugeridos:

1. Leer el $n$ necesario para $\delta = 0.5$ (32) y para $\delta = 0.25$ (126): la mitad del efecto exige cuatro veces más datos.
2. Bajar $\alpha$ a 0.01: el $n$ necesario aumenta para todos los efectos.
3. Cambiar a una cola: el $n$ necesario baja en cerca de 20 %.

## Ejemplo

Ensayo para comparar dos dietas; diferencia mínima relevante de 0.5 desviaciones, $\alpha = 0.05$, potencia 80 %.

1. Aproximación normal: $n = 2(1.96 + 0.842)^2/0.25 = 62.8$.
2. Cálculo exacto con la $t$ no central: 64 por grupo.
3. Para $d = 0.3$: 176 por grupo; para $d = 0.8$: 26.
4. Si se reclutan solo 20 por grupo, la potencia frente a $d = 0.5$ es apenas 0.34.

:::figura[Grupos de 64 con efecto 0.5: la proporción de rechazos se acerca al 80 % planeado.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 64
n2: 64
diferencia: 0.5
```
:::

## Propiedades

- **Efecto al cuadrado:** $n$ escala como $1/d^2$.
- **Variabilidad:** en unidades originales, $n$ crece con $\sigma^2$; reducir el ruido de medición ahorra muestra.
- **Diseño:** pareamiento, bloques o covariables reducen la varianza y el $n$ necesario.
- **Pérdidas:** se suele inflar $n$ para compensar abandonos.

:::figura[Curvas para 50, 100 y 200: con muestras grandes se detectan efectos pequeños con alta potencia.]{componente="HypothesisTestViz"}
```yaml
modo: curva-potencia
n: 50
```
:::

## Errores comunes

- **Calcular la potencia con el efecto observado después del estudio.** No informa nada nuevo.
- **Usar el efecto de un piloto pequeño.** Suele estar sobreestimado y lleva a estudios con poca potencia.
- **Planear sin considerar abandonos o datos faltantes.**

:::figura[Veinte por grupo frente a un efecto de 0.5: el estudio rechaza solo en poco más de un tercio de las réplicas.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 20
n2: 20
diferencia: 0.5
```
:::

## Conexiones

Usa la [[curva-de-potencia]], la [[potencia-estadistica]] y el [[tamano-del-efecto]]. Ignorarlo produce estudios de baja potencia, una de las causas de la [[crisis-de-replicacion]].

## Formulario

:::formula[Dos medias, por grupo]
$$
n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2}
$$

- $n$: tamaño de cada grupo; $d$: efecto estandarizado, diferencia de medias entre la desviación; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $z_{1-\beta}$: cuantil normal de la potencia deseada; $\alpha$: nivel; $1 - \beta$: potencia.
:::

:::formula[Una media]
$$
n \approx \frac{(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2}
$$

- $n$: tamaño de la muestra; $d$: efecto estandarizado, distancia entre la media verdadera y la nula en desviaciones; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $z_{1-\beta}$: cuantil normal de la potencia deseada.
:::

:::formula[Efecto mínimo detectable con n fijo]
$$
d_{\min} = (z_{1-\alpha/2} + z_{1-\beta})\sqrt{\frac{2}{n}}
$$

- $d_{\min}$: menor efecto estandarizado que se detecta con potencia $1 - \beta$; $n$: tamaño de cada uno de los dos grupos; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $z_{1-\beta}$: cuantil normal de la potencia.
:::
